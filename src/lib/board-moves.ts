/**
 * D2.2b: stage moves on the API board (backend POST leads/{id}/move/), as pure state and decisions
 * tested in Node, plus `runMove`, the one move operation, with its requests and effects injected.
 *
 * Contract (backend apps/leads/editing.py move_lead, gates.py; audits D2.2a / D2.2b):
 *   - the request is {expected_version, board, stage}: the card's version, the CURRENT board, the
 *     target stage; `reason` is not sent;
 *   - 200 answers the lead detail with its new version; the backend locks the lead row, checks the
 *     version, and writes the stage history and event in one transaction;
 *   - the backend is the only authority on gates: nothing here predicts or restricts a gated move.
 *     A 409 gate refusal is a failure like any other, never a success.
 *
 * Rules kept here:
 *   - only a regular stage column is a destination; the Sales hand-off column never is, and its
 *     cards (Operations deals) are never moved from the Sales board;
 *   - the optimistic move lives in an OVERLAY next to the server data, never in the query cache:
 *     rollback is dropping the entry, and fresh server data replaces everything;
 *   - a lead with an entry in the overlay is locked: no second move is started for it, until its
 *     move failed (entry dropped) or succeeded AND a board overview fetched after the success has
 *     arrived (settleOverlay);
 *   - a move POST is sent once. A result that may or may not have been committed (network failure,
 *     5xx, unreadable answer) is reconciled with GET leads/{id}/, never by sending the POST again:
 *       target stage at expected_version + 1   -> this move was applied;
 *       any other change to the lead           -> it changed meanwhile: shown as the server has it;
 *       still at expected_version              -> inconclusive (the POST may still be running): read
 *                                                 once more after RECHECK_DELAY_MS;
 *       inconclusive again, or unreadable      -> UNRESOLVED: the lead stays locked. Only another
 *                                                 read of the lead that establishes a change releases
 *                                                 it (board-move-reconciler.ts: automatic follow-ups
 *                                                 and Check again). A board refresh never does: it is
 *                                                 no proof that the POST applied or failed.
 *
 * Relative imports only: this module is also loaded by the Node test runner.
 */
import { fetchLead, moveLead, type LeadPoster } from '../services/api/leads.ts'
import type { BoardGetter } from '../services/api/boards.ts'
import type { BoardCardModel } from './board-adapter.ts'
import type { LeadDetail, MoveGate } from '../types/api/lead.ts'

// --- drop targets -------------------------------------------------------------------------------

/** What a move decision needs to know about a column. */
export interface MoveColumn {
  /** The stage id, or 'handoff'. */
  id: string
  kind: 'stage' | 'handoff'
}

export type DropDecision =
  | { ok: true; stageId: string }
  | { ok: false; reason: 'noTarget' | 'fromHandoff' | 'handoff' | 'sameColumn' }

/** Whether a column accepts dropped cards: regular stage columns only, never the hand-off. */
export const isDropTarget = (column: MoveColumn) => column.kind === 'stage'

/** Whether a card shown in `column` may be picked up at all (hand-off cards never). */
export const isDraggableFrom = (column: MoveColumn) => column.kind === 'stage'

/**
 * Whether dropping a card from `from` on `to` is a stage move to send. Dropping on its own column
 * does nothing (there is no reordering in API mode), and the hand-off is neither a source nor a target.
 */
export function dropDecision(from: MoveColumn | null | undefined, to: MoveColumn | null | undefined): DropDecision {
  if (!from || !to) return { ok: false, reason: 'noTarget' }
  if (!isDraggableFrom(from)) return { ok: false, reason: 'fromHandoff' }
  if (!isDropTarget(to)) return { ok: false, reason: 'handoff' }
  if (from.id === to.id) return { ok: false, reason: 'sameColumn' }
  return { ok: true, stageId: to.id }
}

// --- the overlay --------------------------------------------------------------------------------

export interface PendingMove {
  leadId: string
  /** The board the move was made on; it is shown on that board only. */
  boardId: string
  /** The board snapshot (paging generation) the card was dragged in. */
  generation: string
  fromColumnId: string
  toColumnId: string
  /** The card as it was dragged. */
  card: BoardCardModel
  /** The version sent as expected_version. */
  expectedVersion: number
  /**
   * pending: waiting for the answer; confirmed: the server has the lead at `toColumnId` (this move,
   * or its current stage after a concurrent change); unresolved: the outcome could not be
   * established. Every status locks the lead.
   */
  status: 'pending' | 'confirmed' | 'unresolved'
  /** The lead's version after the move (once confirmed). */
  version: number | null
  /** When the move was confirmed (ms since the epoch): overviews fetched later settle it. */
  confirmedAt: number | null
  /** When the outcome was found unresolved (ms since the epoch). */
  unresolvedAt: number | null
}

/** An inconclusive first read is repeated once after this long (the POST may still be committing). */
export const RECHECK_DELAY_MS = 2_000


export interface MoveOverlay {
  readonly moves: Readonly<Record<string, PendingMove>>
}

export const emptyOverlay: MoveOverlay = { moves: {} }

/** A lead with a move in the overlay accepts no other move. */
export const isMoveLocked = (overlay: MoveOverlay, leadId: string) => Object.hasOwn(overlay.moves, leadId)

export interface MoveStart {
  leadId: string
  boardId: string
  generation: string
  fromColumnId: string
  toColumnId: string
  card: BoardCardModel
}

/** Records a new pending move; null when the lead is already moving (nothing may be sent). */
export function startMove(overlay: MoveOverlay, start: MoveStart): MoveOverlay | null {
  if (isMoveLocked(overlay, start.leadId)) return null
  const move: PendingMove = { ...start, expectedVersion: start.card.version, status: 'pending', version: null, confirmedAt: null, unresolvedAt: null }
  return { moves: { ...overlay.moves, [start.leadId]: move } }
}

/**
 * The server has the lead at `stageId` (default: the move's target) with `version`: kept (still
 * locked) and shown there until a later overview settles it. A stage that is not a column of this
 * board (the lead went to another board meanwhile) hides the card until then.
 */
export function confirmMove(overlay: MoveOverlay, leadId: string, version: number, at: number, stageId?: string): MoveOverlay {
  const move = overlay.moves[leadId]
  if (!move) return overlay
  return { moves: { ...overlay.moves, [leadId]: { ...move, status: 'confirmed', version, confirmedAt: at, toColumnId: stageId ?? move.toColumnId, unresolvedAt: null } } }
}

/** The outcome could not be established: the lead stays locked, shown as the server data has it, until a read of the lead establishes it. */
export function markUnresolved(overlay: MoveOverlay, leadId: string, at: number): MoveOverlay {
  const move = overlay.moves[leadId]
  if (!move) return overlay
  return { moves: { ...overlay.moves, [leadId]: { ...move, status: 'unresolved', unresolvedAt: at } } }
}

/** The move was not applied (or its result is unknown): the entry goes, so the server data shows again. */
export function rollbackMove(overlay: MoveOverlay, leadId: string): MoveOverlay {
  if (!isMoveLocked(overlay, leadId)) return overlay
  const moves = { ...overlay.moves }
  delete moves[leadId]
  return { moves }
}

/**
 * An overview of `boardId` fetched at `overviewUpdatedAt` arrived: confirmed moves on that board
 * that it already includes (confirmed at or before the fetch completed) are dropped, so the
 * server's columns, counts and cursors take over and the lead unlocks. Pending and unresolved moves
 * always stay: an overview says nothing about a POST whose outcome is unknown (an unresolved move is
 * confirmed, and so settled here, only by a read of the lead). Returns the same object when nothing changes.
 */
export function settleOverlay(overlay: MoveOverlay, boardId: string, overviewUpdatedAt: number): MoveOverlay {
  let moves: Record<string, PendingMove> | null = null
  for (const [id, move] of Object.entries(overlay.moves)) {
    const settled = move.status === 'confirmed' && move.confirmedAt !== null && move.confirmedAt <= overviewUpdatedAt
    if (move.boardId === boardId && settled) {
      moves ??= { ...overlay.moves }
      delete moves[id]
    }
  }
  return moves ? { moves } : overlay
}

// --- what the board shows -----------------------------------------------------------------------

/** One column as the board would show it without the overlay. */
export interface OverlayColumnInput {
  id: string
  kind: 'stage' | 'handoff'
  /** The stage key and name (a moved card shows its new stage); null for the hand-off. */
  key: string | null
  name: string
  /** The server's count for the whole column. */
  count: number
  /** The cards shown: the overview's, then the loaded pages', in server order. */
  cards: BoardCardModel[]
  /** The column has more cards on the server (a next cursor). */
  hasMore: boolean
}

export interface OverlayColumn {
  count: number
  cards: BoardCardModel[]
}

export interface OverlayResult {
  columns: Record<string, OverlayColumn>
  /** Leads with a move in progress on this board (shown as pending, not draggable). */
  pending: Set<string>
  /** Those of them whose outcome is unknown (offered Check again). */
  unresolved: Set<string>
}

/** The server's Newest first order: created_at descending, then the lead number descending. */
export const newestFirst = (a: BoardCardModel, b: BoardCardModel) => b.createdAt - a.createdAt || b.number - a.number

/**
 * Whether a card can be shown in a column without breaking the server order or paging: always when
 * the column is fully loaded; otherwise only if it sorts before the last card shown (a card past
 * the loaded range belongs to a page not loaded yet, and would appear out of order or twice).
 */
export function fitsLoadedRange(cards: BoardCardModel[], hasMore: boolean, card: BoardCardModel): boolean {
  if (!hasMore) return true
  const last = cards[cards.length - 1]
  return last !== undefined && newestFirst(card, last) < 0
}

/**
 * The columns with this board's moves applied: each moving card is hidden wherever the server data
 * shows it and shown in its target when it fits the loaded range; counts move by one. An unresolved
 * move changes nothing shown (where the lead is, is unknown): its card is only marked as busy.
 *
 * Counts: the server counts belong to the snapshot they came with. For a move made in this same
 * snapshot, the source loses one and the target gains one. After a newer overview arrived (another
 * move's refresh), the card's place in the fresh data decides: still in the source column, the
 * counts are adjusted; already in the target, or not loaded anywhere, the server counts stand.
 */
export function applyMoveOverlay(columns: OverlayColumnInput[], overlay: MoveOverlay, ctx: { boardId: string; generation: string }): OverlayResult {
  const all = Object.values(overlay.moves).filter((m) => m.boardId === ctx.boardId)
  const out: Record<string, OverlayColumn> = {}
  for (const c of columns) out[c.id] = { count: c.count, cards: c.cards }
  if (all.length === 0) return { columns: out, pending: new Set(), unresolved: new Set() }
  const locked = new Set(all.map((m) => m.leadId))
  const moves = all.filter((m) => m.status !== 'unresolved')

  const moving = new Set(moves.map((m) => m.leadId))
  const where = new Map<string, string>()
  for (const c of columns) for (const card of c.cards) if (moving.has(card.id) && !where.has(card.id)) where.set(card.id, c.id)
  const byId = new Map(columns.map((c) => [c.id, c]))
  for (const c of columns) out[c.id] = { count: c.count, cards: c.cards.filter((card) => !moving.has(card.id)) }

  for (const move of moves) {
    const target = byId.get(move.toColumnId)
    const adjust = move.generation === ctx.generation || where.get(move.leadId) === move.fromColumnId
    if (adjust && out[move.fromColumnId] && target) {
      out[move.fromColumnId] = { ...out[move.fromColumnId], count: Math.max(0, out[move.fromColumnId].count - 1) }
      out[target.id] = { ...out[target.id], count: out[target.id].count + 1 }
    }
    if (!target || target.kind !== 'stage') continue
    const shown = out[target.id].cards
    const card: BoardCardModel = {
      ...move.card,
      version: move.version ?? move.card.version,
      stage: { id: target.id, key: target.key ?? move.card.stage.key, name: target.name },
    }
    if (shown.some((c) => c.id === card.id) || !fitsLoadedRange(shown, target.hasMore, card)) continue
    out[target.id] = { ...out[target.id], cards: [...shown, card].sort(newestFirst) }
  }
  return { columns: out, pending: locked, unresolved: new Set(all.filter((m) => m.status === 'unresolved').map((m) => m.leadId)) }
}

// --- failures -----------------------------------------------------------------------------------

export type MoveFailureKind =
  | 'invalid' // 400 (and any other refusal that is not one of the below)
  | 'forbidden' // 403: no leads.edit
  | 'leadGone' // 404 lead_not_found
  | 'destinationGone' // 404 board_not_found / stage_not_found
  | 'conflict' // 409 version_conflict
  | 'gate' // 409 move_form_unavailable
  | 'hold' // 409 pre_operation_hold_off
  | 'sessionEnded' // 401 after the session's own refresh and retry
  | 'ambiguous' // the move may or may not have been applied

export interface MoveFailure {
  kind: MoveFailureKind
  message: string
  /** What to fetch again afterwards. */
  refresh: 'none' | 'views' | 'boardsAndViews'
  /** Stop offering moves for the rest of the session (the server refused the permission). */
  disableDragging: boolean
  gate?: MoveGate
}

const ACRONYMS: Record<string, string> = { arv: 'ARV', tc: 'TC', mao: 'MAO' }

/** A gate requirement key as words: "cash_mao" -> "cash MAO", "operation_rep" -> "operation rep". */
export const requirementLabel = (key: string) => key.split('_').filter(Boolean).map((w) => ACRONYMS[w] ?? w).join(' ')

const detailOf = (e: { detail?: unknown } | null, fallback: string) => (e && typeof e.detail === 'string' && e.detail.trim() ? e.detail.trim() : fallback)

const failure = (kind: MoveFailureKind, message: string, refresh: MoveFailure['refresh'] = 'none', extra: Partial<MoveFailure> = {}): MoveFailure =>
  ({ kind, message, refresh, disableDragging: false, ...extra })

/** How a failed move POST is handled. Every refusal rolls the card back; only 'ambiguous' is reconciled. */
export function classifyMoveError(error: unknown): MoveFailure {
  const e = error as { status?: unknown; code?: unknown; detail?: unknown; gate?: unknown } | null
  const status = e && typeof e.status === 'number' ? e.status : 0
  const code = e && typeof e.code === 'string' ? e.code : ''
  // No answer, a server failure, or an answer that could not be read: the commit is unknown.
  if (status === 0 || status >= 500 || (status >= 200 && status < 300)) {
    return failure('ambiguous', "The move couldn't be confirmed. Checking the lead…")
  }
  if (status === 401) return failure('sessionEnded', 'Your session has ended. Sign in again.')
  if (status === 403) return failure('forbidden', "You don't have permission to move leads.", 'none', { disableDragging: true })
  if (status === 404) {
    if (code === 'lead_not_found') return failure('leadGone', 'This lead is no longer available. The board was refreshed.', 'views')
    return failure('destinationGone', 'That stage is no longer available. The board was refreshed.', 'boardsAndViews')
  }
  if (status === 409 && code === 'version_conflict') {
    return failure('conflict', 'Someone else changed this lead. The board was refreshed — try the move again.', 'views')
  }
  if (status === 409 && code === 'move_form_unavailable') {
    const gate = e?.gate as MoveGate | undefined
    const detail = detailOf(e, "This move needs a form that isn't available yet, so the lead was not moved.")
    const needs = gate && gate.requires.length ? ` It requires: ${gate.requires.map(requirementLabel).join(', ')}.` : ''
    return failure('gate', `${detail}${needs}`, 'none', gate ? { gate } : {})
  }
  if (status === 409 && code === 'pre_operation_hold_off') {
    const gate = e?.gate as MoveGate | undefined
    return failure('hold', detailOf(e, 'Moves into Under Contract, Pre Operation are refused while Pre-Operation hold is off.'), 'none', gate ? { gate } : {})
  }
  if (status === 409) return failure('invalid', detailOf(e, "The lead wasn't moved."), 'views')
  return failure('invalid', detailOf(e, "The lead wasn't moved."))
}

// --- reconciling an ambiguous result -----------------------------------------------------------

export type Reconciliation = 'moved' | 'changed' | 'inconclusive' | 'unknown'

/**
 * What the lead as read back says about a move whose POST result is unknown:
 *   on the target board and stage, version expected + 1   -> moved (this move, and only it, was applied)
 *   any other version                                     -> changed (the POST, if still running, can no
 *                                                            longer pass the backend's version check)
 *   the expected version (normally: still at the source)  -> inconclusive (the POST may still run)
 *   not read, or another lead                             -> unknown
 */
export function reconcileMove(
  attempt: { leadId?: string; boardId?: string; fromStageId: string; toStageId: string; expectedVersion: number },
  lead: LeadDetail | null,
): Reconciliation {
  if (!lead || (attempt.leadId !== undefined && lead.id !== attempt.leadId)) return 'unknown'
  const onTargetBoard = attempt.boardId === undefined || lead.board.id === attempt.boardId
  if (onTargetBoard && lead.stage.id === attempt.toStageId && lead.version === attempt.expectedVersion + 1) return 'moved'
  if (lead.version !== attempt.expectedVersion) return 'changed'
  return 'inconclusive'
}

// --- the move operation -------------------------------------------------------------------------

export interface MoveAttempt {
  companyId: string
  leadId: string
  /** The current board: the move's source and target board (drag and drop never leaves the board). */
  boardId: string
  fromStageId: string
  toStageId: string
  expectedVersion: number
}

export type MoveOutcome =
  | { kind: 'moved'; version: number; confirmedBy: 'response' | 'reconciliation' }
  | { kind: 'refused'; failure: MoveFailure }
  /** The lead changed meanwhile (another move or edit, maybe this one among others): shown as the server has it. */
  | { kind: 'changed'; version: number; stageId: string }
  /** The outcome could not be established: the lead stays locked until a read of the lead establishes it. */
  | { kind: 'unresolved' }

export interface MoveEffects {
  post: LeadPoster
  get: BoardGetter
  /** The server has the lead at `stageId` with `version`. Called BEFORE any refresh is asked for, so fresh data settles it. */
  confirmed: (version: number, stageId: string) => void
  /** The move was refused: not applied. */
  rolledBack: () => void
  /** The outcome is unknown: keep the lead locked. */
  unresolved: () => void
  /** Ask for every board view of the company again (coalesced by the query client). */
  refreshViews: () => void
  /** Ask for the board list again. */
  refreshBoards: () => void
  /** Waits (injected so tests need not). */
  sleep: (ms: number) => Promise<void>
}

/**
 * One stage move, from POST to refresh. Sends the POST exactly once; never resends it. Everything
 * that must happen after the answer (overlay, refresh) happens here, so it still happens when the
 * board that started the move is no longer on screen. An 'unresolved' outcome is handed to the
 * move reconciler (board-move-reconciler.ts), which keeps reading the lead.
 */
export async function runMove(attempt: MoveAttempt, fx: MoveEffects): Promise<MoveOutcome> {
  let lead: LeadDetail
  try {
    lead = await moveLead(fx.post, attempt.companyId, attempt.leadId, { expected_version: attempt.expectedVersion, board: attempt.boardId, stage: attempt.toStageId })
  } catch (error) {
    const failed = classifyMoveError(error)
    if (failed.kind === 'ambiguous') return reconcileAmbiguous(attempt, fx)
    fx.rolledBack()
    if (failed.refresh === 'boardsAndViews') fx.refreshBoards()
    if (failed.refresh !== 'none') fx.refreshViews()
    return { kind: 'refused', failure: failed }
  }
  fx.confirmed(lead.version, attempt.toStageId)
  fx.refreshViews()
  return { kind: 'moved', version: lead.version, confirmedBy: 'response' }
}

async function readBack(attempt: MoveAttempt, fx: Pick<MoveEffects, 'get'>): Promise<{ result: Reconciliation; lead: LeadDetail | null }> {
  let lead: LeadDetail | null = null
  try {
    lead = await fetchLead(fx.get, attempt.companyId, attempt.leadId)
  } catch {
    lead = null // a 404, a refusal or no connection: nothing is established
  }
  return { result: reconcileMove(attempt, lead), lead }
}

/** A read that establishes the outcome is applied (overlay, then refresh); anything else changes nothing. */
function applyRead(attempt: MoveAttempt, fx: MoveEffects, { result, lead }: { result: Reconciliation; lead: LeadDetail | null }): MoveOutcome {
  if (result === 'moved' && lead) {
    fx.confirmed(lead.version, attempt.toStageId)
    fx.refreshViews()
    return { kind: 'moved', version: lead.version, confirmedBy: 'reconciliation' }
  }
  if (result === 'changed' && lead) {
    fx.confirmed(lead.version, lead.stage.id)
    fx.refreshViews()
    return { kind: 'changed', version: lead.version, stageId: lead.stage.id }
  }
  return { kind: 'unresolved' }
}

async function reconcileAmbiguous(attempt: MoveAttempt, fx: MoveEffects): Promise<MoveOutcome> {
  let read = await readBack(attempt, fx)
  if (read.result === 'inconclusive') {
    await fx.sleep(RECHECK_DELAY_MS)
    read = await readBack(attempt, fx)
  }
  const outcome = applyRead(attempt, fx, read)
  if (outcome.kind === 'unresolved') {
    fx.unresolved()
    fx.refreshViews() // shows the latest board; it releases nothing
  }
  return outcome
}

/**
 * One more read of an unresolved move's lead (the reconciler's automatic follow-ups and Check
 * again). Releases the lock only on evidence: 'moved' or 'changed'. Never sends the POST.
 */
export async function recheckUnresolved(attempt: MoveAttempt, fx: MoveEffects): Promise<MoveOutcome> {
  return applyRead(attempt, fx, await readBack(attempt, fx))
}

export const UNRESOLVED_MESSAGE = 'The move outcome is still unknown. This lead remains locked until its current state can be confirmed.'

/** The message shown after a move, for the stage the card was dropped on. */
export function moveOutcomeMessage(outcome: MoveOutcome, targetName: string): string {
  switch (outcome.kind) {
    case 'moved':
      return outcome.confirmedBy === 'response' ? `Moved to ${targetName}` : `Moved to ${targetName} (confirmed after a connection problem)`
    case 'refused':
      return outcome.failure.message
    case 'changed':
      return 'This lead changed while the move was being processed. The board shows its current state.'
    case 'unresolved':
      return UNRESOLVED_MESSAGE
  }
}
