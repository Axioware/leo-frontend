/**
 * D1a-2: the Lead Detail stage picker as pure state and decisions, tested in Node.
 *
 * [LEO] The stage chip under the lead name opens a picker: a search box ("Search every column…"),
 * the boards on the left (Active Leads, On Market, Cold Leads, Dead Leads, Under Contract,
 * Canceled & Stuck, Closed), the chosen board's stages on the right. The current board is marked
 * HERE, the current stage NOW (not selectable), the next stage NEXT (highlighted). Search covers
 * every column of every board, grouped by board, with a match count per board. ↑↓ change the
 * column, ←→ the board, Enter moves to the highlighted column. Responding and Resurfaced are
 * "AI ONLY" and greyed out; "Under Contract, Pre Dispo" is greyed out.
 *
 * Data: GET boards/ (board-list API) only, never a hard-coded stage list or stage key.
 *   - Board order [PROP from LEO]: the Sales boards, then the Operations boards, each in the server's
 *     position order (the API lists Operations first; LEO's picker lists Sales first).
 *   - Restricted destinations [CODE, D1a-2b]: the stage's `move_restriction` (backend
 *     gates.destination_restriction): an object when every manual move into the stage is refused.
 *     kind automation_only -> AI ONLY (Responding, Resurfaced); kind operational_hold -> greyed out
 *     (Pre Dispo, while Pre-Operation hold is off); any other well-formed restriction -> greyed out.
 *     Its `detail` explains it. Malformed metadata restricts nothing (the server still decides).
 *   - Automation-only, older backend [CODE, D1a-2a]: `manual_move: false` without a restriction is
 *     still AI ONLY. Never inferred from a name.
 *   - The server remains the authority: should a move into a restricted stage be sent, its 409 is shown.
 *   - Inactive boards and stages are not offered (LEO has no inactive state; the backend refuses
 *     them with stage_inactive). The lead's own board or stage is shown even when inactive, as NOW.
 *
 * Every other destination is offered: gated ones (Cold, Dead, Cancelled) ask for their form when
 * the server answers move_form_required; unsupported gates are refused by the server with a message.
 *
 * Relative imports only: this module is also loaded by the Node test runner.
 */
import { moveOutcomeMessage, type MoveOutcome } from './board-moves.ts'
import type { BoardKind, BoardListItem, BoardListStage } from '../types/api/board.ts'

/**
 * Why a stage cannot be chosen: the lead's own stage, automation-only, an operational hold, or
 * another restriction the server states (a kind this client does not know yet).
 */
export type StageBlock = 'current' | 'automation' | 'hold' | 'restricted'

/** A stage's restriction as the picker uses it: its block and the server's sentence (or null). */
export interface StageRestriction {
  block: Exclude<StageBlock, 'current'>
  detail: string | null
}

const RESTRICTION_BLOCKS: Readonly<Record<string, Exclude<StageBlock, 'current'>>> = { automation_only: 'automation', operational_hold: 'hold' }

/**
 * The restriction the server states for `stage`, or null. `move_restriction` decides: a known kind
 * maps to its block; any other restriction with a kind and a code is honoured as 'restricted'.
 * Missing or malformed metadata (not an object, no kind or code) restricts nothing. Without a
 * restriction, `manual_move: false` (a D1a-2a backend) is still automation-only.
 */
export function stageRestriction(stage: Pick<BoardListStage, 'manual_move' | 'move_restriction'>): StageRestriction | null {
  const r: unknown = stage.move_restriction
  if (r !== null && typeof r === 'object' && !Array.isArray(r)) {
    const { kind, code, detail } = r as Record<string, unknown>
    if (typeof kind === 'string' && kind && typeof code === 'string' && code) {
      const block = Object.hasOwn(RESTRICTION_BLOCKS, kind) ? RESTRICTION_BLOCKS[kind] : 'restricted'
      return { block, detail: typeof detail === 'string' && detail.trim() ? detail.trim() : null }
    }
  }
  return stage.manual_move === false ? { block: 'automation', detail: null } : null
}

export interface PickerStage {
  id: string
  key: string
  name: string
  color: string
  boardId: string
  boardKey: string
  boardName: string
  block: StageBlock | null
  /** The server's sentence for a restricted stage (move_restriction.detail), or null. */
  detail: string | null
  /** The stage after the current one on the lead's board (the first selectable one). */
  next: boolean
}

export interface PickerBoard {
  id: string
  key: string
  name: string
  kind: BoardKind
  /** The lead's board (HERE). */
  current: boolean
  stages: PickerStage[]
}

export interface PickerModel {
  boards: PickerBoard[]
  currentBoardId: string
  currentStageId: string
  /** The NEXT stage's id, or null (the lead is on its board's last selectable stage). */
  nextId: string | null
}

const KIND_ORDER: Record<string, number> = { sales: 0, operations: 1 }

export const isSelectable = (stage: PickerStage | null | undefined): stage is PickerStage => !!stage && stage.block === null

/** The picker's boards and stages for a lead at `position`, from the board-list API. */
export function buildPicker(boards: readonly BoardListItem[] | null | undefined, position: { boardId: string; stageId: string }): PickerModel {
  const list = Array.isArray(boards) ? boards : []
  const ordered = list
    .map((board, index) => ({ board, index }))
    .sort((a, b) => (KIND_ORDER[a.board.kind] ?? 2) - (KIND_ORDER[b.board.kind] ?? 2) || a.board.position - b.board.position || a.index - b.index)
  const out: PickerBoard[] = []
  let nextId: string | null = null
  for (const { board } of ordered) {
    const current = board.id === position.boardId
    const boardActive = board.is_active !== false
    if (!boardActive && !current) continue
    const listed: BoardListItem['stages'] = Array.isArray(board.stages) ? board.stages : []
    const stages = listed
      .map((stage, index) => ({ stage, index }))
      .sort((a, b) => a.stage.position - b.stage.position || a.index - b.index)
      .filter(({ stage }) => stage.id === position.stageId || (boardActive && stage.is_active !== false))
      .map(({ stage }): PickerStage => {
        const restriction = stageRestriction(stage)
        const block: StageBlock | null = stage.id === position.stageId ? 'current' : restriction?.block ?? null
        const detail = block === 'current' ? null : restriction?.detail ?? null
        return { id: stage.id, key: stage.key, name: stage.name, color: stage.color, boardId: board.id, boardKey: board.key, boardName: board.name, block, detail, next: false }
      })
    if (current) {
      const at = stages.findIndex((s) => s.id === position.stageId)
      const next = at >= 0 ? stages.slice(at + 1).find(isSelectable) : undefined
      if (next) { next.next = true; nextId = next.id }
    }
    out.push({ id: board.id, key: board.key, name: board.name, kind: board.kind, current, stages })
  }
  return { boards: out, currentBoardId: position.boardId, currentStageId: position.stageId, nextId }
}

export const stageOf = (model: PickerModel, id: string | null | undefined): PickerStage | null => {
  if (!id) return null
  for (const b of model.boards) for (const s of b.stages) if (s.id === id) return s
  return null
}

// --- search -------------------------------------------------------------------------------------

/** Lower-case, accents removed, trimmed: "Contingent (Inspection)" matches "inspec". */
export const normalizeSearch = (text: string) => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().trim()

export interface SearchGroup {
  board: PickerBoard
  stages: PickerStage[]
}

export interface SearchResult {
  /** Boards with at least one matching column, in picker order. */
  groups: SearchGroup[]
  /** Matching columns per board id (every board listed, zero included). */
  counts: Record<string, number>
}

/** Columns whose name contains the text, on every board; null when the text is blank (no search). */
export function searchPicker(model: PickerModel, text: string): SearchResult | null {
  const needle = normalizeSearch(text)
  if (!needle) return null
  const groups: SearchGroup[] = []
  const counts: Record<string, number> = {}
  for (const board of model.boards) {
    const stages = board.stages.filter((s) => normalizeSearch(s.name).includes(needle))
    counts[board.id] = stages.length
    if (stages.length) groups.push({ board, stages })
  }
  return { groups, counts }
}

// --- navigation ---------------------------------------------------------------------------------

/** The board shown on the right (no search) and the highlighted column (what Enter moves to). */
export interface PickerNav {
  boardId: string | null
  highlightId: string | null
}

const firstSelectable = (stages: readonly PickerStage[]) => stages.find(isSelectable)?.id ?? null

/** What a board offers to highlight first: NEXT on the lead's board, otherwise its first selectable column. */
const entryOf = (model: PickerModel, board: PickerBoard | undefined) =>
  !board ? null : board.current && model.nextId ? model.nextId : firstSelectable(board.stages)

/** When the picker opens: the lead's board, NEXT highlighted. */
export function initialNav(model: PickerModel): PickerNav {
  const board = model.boards.find((b) => b.current) ?? model.boards[0]
  return { boardId: board?.id ?? null, highlightId: entryOf(model, board) }
}

/** After the search text changed: the first selectable match (and its board), or nothing. */
export function navForSearch(model: PickerModel, search: SearchResult | null, nav: PickerNav): PickerNav {
  if (!search) return initialNav(model)
  for (const g of search.groups) {
    const id = firstSelectable(g.stages)
    if (id) return { boardId: g.board.id, highlightId: id }
  }
  return { boardId: nav.boardId, highlightId: null }
}

/** The columns ↑↓ move through: the search results in order, or the shown board's columns. Only selectable ones. */
export function navEntries(model: PickerModel, nav: PickerNav, search: SearchResult | null): PickerStage[] {
  const stages = search ? search.groups.flatMap((g) => g.stages) : model.boards.find((b) => b.id === nav.boardId)?.stages ?? []
  return stages.filter(isSelectable)
}

/** ↑ (-1) / ↓ (+1): the previous / next selectable column; stops at the ends. */
export function stepStage(model: PickerModel, nav: PickerNav, search: SearchResult | null, dir: 1 | -1): PickerNav {
  const entries = navEntries(model, nav, search)
  if (entries.length === 0) return nav
  const at = entries.findIndex((s) => s.id === nav.highlightId)
  const next = at < 0 ? entries[dir === 1 ? 0 : entries.length - 1] : entries[Math.min(entries.length - 1, Math.max(0, at + dir))]
  return { boardId: search ? next.boardId : nav.boardId, highlightId: next.id }
}

/** ← (-1) / → (+1): the previous / next board (with search: the previous / next board with a selectable match). */
export function stepBoard(model: PickerModel, nav: PickerNav, search: SearchResult | null, dir: 1 | -1): PickerNav {
  if (search) {
    const groups = search.groups.filter((g) => g.stages.some(isSelectable))
    if (groups.length === 0) return nav
    const highlighted = stageOf(model, nav.highlightId)
    const at = groups.findIndex((g) => g.board.id === (highlighted?.boardId ?? nav.boardId))
    const target = groups[at < 0 ? 0 : Math.min(groups.length - 1, Math.max(0, at + dir))]
    return { boardId: target.board.id, highlightId: firstSelectable(target.stages) }
  }
  if (model.boards.length === 0) return nav
  const at = model.boards.findIndex((b) => b.id === nav.boardId)
  const board = model.boards[at < 0 ? 0 : Math.min(model.boards.length - 1, Math.max(0, at + dir))]
  return chooseBoard(model, board.id)
}

/** A board chosen on the left: shown on the right, its entry column highlighted. */
export function chooseBoard(model: PickerModel, boardId: string): PickerNav {
  const board = model.boards.find((b) => b.id === boardId)
  return { boardId: board?.id ?? null, highlightId: entryOf(model, board) }
}

/** The destination Enter moves to: the highlighted column, when it can be chosen. */
export const enterTarget = (model: PickerModel, nav: PickerNav): PickerStage | null => {
  const stage = stageOf(model, nav.highlightId)
  return isSelectable(stage) ? stage : null
}

/** Why a column is greyed out, in words (title and screen readers): the server's sentence when it gave one. */
export function blockReason(stage: PickerStage): string | null {
  switch (stage.block) {
    case 'current':
      return 'The lead is in this column now.'
    case 'automation':
      return stage.detail ?? 'Leads enter this column through automation only.'
    case 'hold':
      return stage.detail ?? 'An operational hold refuses every manual move into this column.'
    case 'restricted':
      return stage.detail ?? 'Leads cannot be moved into this column by hand.'
    default:
      return null
  }
}

// --- messages on the lead page -------------------------------------------------------------------

/**
 * A move's outcome as the lead page reports it. The board wording ("The board was refreshed") is
 * replaced where it would be wrong here; everything else is the board's message.
 */
export function leadMoveMessage(outcome: MoveOutcome, targetName: string): string {
  if (outcome.kind === 'changed') return 'This lead changed while the move was being processed. The page shows its current state.'
  if (outcome.kind === 'refused') {
    switch (outcome.failure.kind) {
      case 'conflict':
        return 'Someone else changed this lead, so it was not moved. The lead was refreshed — try the move again.'
      case 'leadGone':
        return 'This lead is no longer available, so it was not moved.'
      case 'destinationGone':
        return 'That stage is no longer available, so the lead was not moved. The stage list was refreshed.'
      case 'gateMismatch':
        return "This move's form no longer matches the destination, so the lead was not moved. The stage list was refreshed."
      case 'handoffRefused':
        return outcome.failure.message.replace('The board was refreshed.', 'The lead was refreshed.')
      default:
        break
    }
  }
  return moveOutcomeMessage(outcome, targetName)
}
