/**
 * D2.1b: the decisions behind the API-backed board page, kept pure so they are tested in Node:
 * which page renders (demo or API), which board opens, the query keys, the retry rule, how a
 * board overview becomes the columns the UI draws, and how failures are presented.
 *
 * Relative imports only: this module is also loaded by the Node test runner.
 */
import { boardFilterKey, type BoardQuery } from './board-query.ts'
import { adaptBoardCards, type BoardCardModel } from './board-adapter.ts'
import type { BoardKind, BoardListItem, BoardView } from '../types/api/board.ts'
import type { GateHint } from '../types/api/moveForms.ts'
import { HANDOFF_GATE, handoffGateOf, opensDialog } from './move-forms.ts'

// --- demo or API ------------------------------------------------------------------------------

export type BoardPageMode = 'demo' | 'api'

/** API mode exactly when a backend is configured (env.authEnabled); otherwise the demo, unchanged. */
export const boardPageMode = (authEnabled: boolean): BoardPageMode => (authEnabled ? 'api' : 'demo')

/** The demo page's board id ('acq' | 'dispo') for a backend board kind. */
export const demoBoardOf = (kind: BoardKind): 'acq' | 'dispo' => (kind === 'sales' ? 'acq' : 'dispo')

// --- which board opens ------------------------------------------------------------------------

export type BoardSelection =
  | { kind: 'board'; board: BoardListItem }
  /** The member may see no board of this kind. */
  | { kind: 'noAccess' }
  /** The URL names a board that is not one of this kind the member may see. Never replaced silently. */
  | { kind: 'unavailable'; requestedId: string; fallback: BoardListItem }

const byPosition = (boards: BoardListItem[]) => [...boards].sort((a, b) => a.position - b.position || a.name.localeCompare(b.name))

/** This kind's boards in tab order (position, then name), whatever order the list came in. */
export const boardsOfKind = (boards: BoardListItem[], kind: BoardKind) => byPosition(boards.filter((b) => b.kind === kind))

/**
 * No board in the URL: the first board of the kind by position. A board in the URL: that board
 * if it is of this kind and visible; otherwise 'unavailable' (the page says so and offers the
 * default board) rather than quietly opening something else.
 */
export function selectBoard(boards: BoardListItem[], kind: BoardKind, requestedId: string | null | undefined): BoardSelection {
  const own = boardsOfKind(boards, kind)
  const fallback = own[0]
  if (!fallback) return { kind: 'noAccess' }
  if (!requestedId) return { kind: 'board', board: fallback }
  const requested = own.find((b) => b.id === requestedId)
  return requested ? { kind: 'board', board: requested } : { kind: 'unavailable', requestedId, fallback }
}

// --- query keys ---------------------------------------------------------------------------------

/**
 * Every key starts with the company id, so a workspace switch can never answer from another
 * company's cache (the auth store also clears the cache when the workspace changes). The view key
 * also holds the board id and the filter key, so another board or other filters never reuse it.
 */
export const boardKeys = {
  all: (companyId: string) => ['board', companyId] as const,
  list: (companyId: string) => ['board', companyId, 'list'] as const,
  tags: (companyId: string) => ['board', companyId, 'tags'] as const,
  /** The prefix of every board view of the company (invalidated after a stage move, D2.2). */
  views: (companyId: string) => ['board', companyId, 'view'] as const,
  view: (companyId: string, boardId: string, query: BoardQuery = {}) => ['board', companyId, 'view', boardId, boardFilterKey(query)] as const,
  /** D2.2c: the company's move-form definitions (GET move-forms/). */
  moveForms: (companyId: string) => ['board', companyId, 'move-forms'] as const,
}

/**
 * Retry a failed read once, and only when it may succeed: a network failure or a 5xx. A 4xx
 * (refused, not found, bad parameter) and a cancelled request are final. The session has already
 * refreshed and retried a 401 once on its own.
 */
export function shouldRetryBoardRead(failureCount: number, error: unknown): boolean {
  if (failureCount >= 1) return false
  const e = error as { status?: unknown; code?: unknown } | null
  if (!e || typeof e.status !== 'number') return false
  if (e.code === 'aborted') return false
  return e.status === 0 || e.status >= 500
}

// --- failures -----------------------------------------------------------------------------------

export type BoardFailure =
  /** 404 board_not_found: the board is gone or may not be seen; the default board is offered. */
  | { kind: 'unavailable' }
  /** 403: the member may not see this board's leads. No permission detail is shown. */
  | { kind: 'noAccess' }
  /** Anything else: the server's message (or a generic one) and a retry. */
  | { kind: 'error'; message: string }

const GENERIC = "The board couldn't be loaded. Try again."

export function classifyBoardFailure(error: unknown): BoardFailure {
  const e = error as { status?: unknown; code?: unknown; detail?: unknown } | null
  if (e && e.status === 404 && e.code === 'board_not_found') return { kind: 'unavailable' }
  if (e && e.status === 403) return { kind: 'noAccess' }
  const detail = e && typeof e.detail === 'string' && e.detail.trim() ? e.detail : GENERIC
  return { kind: 'error', message: detail }
}

// --- the board model ----------------------------------------------------------------------------

/** The hand-off column has no stage colour on the backend: the existing Under Contract colour. */
export const HANDOFF_COLOR = '#e5e7eb'

export interface BoardColumnModel {
  /** The stage id, or 'handoff'. */
  id: string
  kind: 'stage' | 'handoff'
  /** The stage's stable key as the server sent it; null for the hand-off column (it is not a stage). */
  key: string | null
  name: string
  color: string
  /** The server's count for the whole column (never the loaded cards). */
  count: number
  cards: BoardCardModel[]
  /** Matching cards not in the overview response (Load more pages them in; see board-pagination). */
  notLoaded: number
  nextCursor: string | null
  /**
   * D2.2c-1 hint: the gate of a move here from another column of this board (the only moves drag and
   * drop makes); null when there is none, for the hand-off, or when the backend sends no hint.
   * Informational only: the move endpoint decides.
   */
  moveGate: GateHint | null
  /**
   * D2.2c-4, the hand-off column only (null / false on stage columns): the Operations source board
   * (where a hand-off lands, on its first stage), the server's hand-off entry gate hint, and whether
   * a card dropped here is handed off: the hint is a supported Under Contract gate this page has a
   * dialog for AND this board is a Sales board entering the Under Contract board (handoffGateOf).
   */
  sourceBoardId: string | null
  entryGate: GateHint | null
  acceptsHandoff: boolean
}

export interface BoardTabModel {
  id: string
  name: string
  count: number
  active: boolean
}

export interface BoardModel {
  boardId: string
  /** The board's stable key and kind as the server sent them. */
  boardKey: string
  boardKind: BoardKind
  boardName: string
  headerTotal: number
  /** The active sort's label, as the server names it. */
  sortLabel: string
  tabs: BoardTabModel[]
  /** Regular columns in the server's order, then the hand-off column when there is one. */
  columns: BoardColumnModel[]
  hasHandoff: boolean
  financialsSupported: boolean
  /** True when no column has any matching card. */
  isEmpty: boolean
}

/** A gate hint exactly as the backend shapes it ({key: string, supported: boolean}); anything else is no hint. */
export function gateHintOf(value: unknown): GateHint | null {
  if (!value || typeof value !== 'object') return null
  const { key, supported } = value as Record<string, unknown>
  return typeof key === 'string' && key !== '' && typeof supported === 'boolean' ? { key, supported } : null
}

/** A board overview as the page draws it. Order and counts are the server's; nothing is recomputed. */
export function buildBoardModel(view: BoardView): BoardModel {
  const columns: BoardColumnModel[] = view.columns.map((c) => {
    const cards = adaptBoardCards(c.cards)
    return {
      id: c.id, kind: 'stage', key: c.key, name: c.name, color: c.color, count: c.count, cards, notLoaded: Math.max(0, c.count - cards.length), nextCursor: c.next_cursor,
      moveGate: gateHintOf(c.move_gate), sourceBoardId: null, entryGate: null, acceptsHandoff: false,
    }
  })
  if (view.handoff) {
    const cards = adaptBoardCards(view.handoff.cards)
    const source = view.handoff.source_board
    const entryGate = gateHintOf(view.handoff.entry_gate)
    const acceptsHandoff = entryGate !== null && entryGate.key === HANDOFF_GATE && opensDialog(entryGate)
      && !!source && handoffGateOf({ boardId: view.board.id, boardKind: view.board.kind }, { boardId: source.id, boardKey: source.key }) === HANDOFF_GATE
    columns.push({
      id: view.handoff.id, kind: 'handoff', key: null, name: view.handoff.name, color: HANDOFF_COLOR, count: view.handoff.count, cards,
      notLoaded: Math.max(0, view.handoff.count - cards.length), nextCursor: view.handoff.next_cursor, moveGate: null,
      sourceBoardId: source?.id ?? null, entryGate, acceptsHandoff,
    })
  }
  return {
    boardId: view.board.id,
    boardKey: view.board.key,
    boardKind: view.board.kind,
    boardName: view.board.name,
    headerTotal: view.header_total,
    sortLabel: view.sort.options.find((o) => o.key === view.sort.active)?.label ?? view.sort.active,
    tabs: view.tabs.map((t) => ({ id: t.id, name: t.name, count: t.count, active: t.id === view.board.id })),
    columns,
    hasHandoff: view.handoff !== null,
    financialsSupported: view.financials.supported === true,
    isEmpty: columns.every((c) => c.count === 0),
  }
}

// --- display helpers ------------------------------------------------------------------------------

/**
 * A decimal string as dollars, from the string itself (no float): "185000.10" -> "$185,000.10",
 * "185000.00" -> "$185,000". null or a malformed value -> null (nothing is shown).
 */
export function formatDecimalUsd(value: string | null | undefined): string | null {
  if (value == null) return null
  const m = /^(-)?(\d+)(?:\.(\d+))?$/.exec(value.trim())
  if (!m) return null
  const [, minus, whole, fraction = ''] = m
  const grouped = whole.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const cents = /[1-9]/.test(fraction) ? `.${fraction.padEnd(2, '0')}` : ''
  return `${minus ?? ''}$${grouped}${cents}`
}

/** "leads" on Sales, "deals" on Operations, singular for one. */
export const boardNoun = (kind: BoardKind, n: number) => (kind === 'sales' ? (n === 1 ? 'lead' : 'leads') : n === 1 ? 'deal' : 'deals')
