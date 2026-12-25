/**
 * D2.1c: "Load more" for one board column, as pure state transitions (tested in Node).
 *
 * Contract (backend D2.0, apps/leads/board.py _page / column_page, ColumnPageSerializer): a column
 * or hand-off column carries `next_cursor`; a string means more cards exist, null means the last
 * page. There is no separate has_more flag. A page answer is {board_id, column, count, cards,
 * next_cursor}; its cards continue the column in the server's order (Newest first).
 *
 * Rules kept here:
 *   - each column pages on its own; the overview's cards are never replaced or reordered;
 *   - appended cards keep the server order, and a card already shown is never shown twice;
 *   - the column count stays the overview's server count (never the loaded cards);
 *   - a failed page keeps its cursor, so "Try again" asks for the same page;
 *   - an empty page that still carries a cursor leaves Load more available.
 *
 * Relative imports only: this module is also loaded by the Node test runner.
 */
import type { BoardCardModel } from './board-adapter.ts'

export interface ColumnPaging {
  /** Cards loaded after the overview's, in server order. */
  extra: BoardCardModel[]
  /** The cursor for the next page; null: no more cards. */
  cursor: string | null
  loading: boolean
  /** The last page request's failure; null when there is none. */
  error: PageError | null
}

/**
 * `reloadBoard`: the server refused the cursor itself (400 invalid_cursor), so asking again with
 * it cannot succeed; the board overview must be reloaded instead. Otherwise retry the same cursor.
 */
export interface PageError {
  message: string
  reloadBoard: boolean
}

/** What a column needs from the overview to page. */
export interface PageableColumn {
  cards: BoardCardModel[]
  nextCursor: string | null
}

export const initialPaging = (column: PageableColumn): ColumnPaging => ({ extra: [], cursor: column.nextCursor, loading: false, error: null })

/** The column's paging state, or its starting state when nothing has been loaded yet. */
export const pagingOf = (column: PageableColumn, state: ColumnPaging | undefined): ColumnPaging => state ?? initialPaging(column)

/** A page request may start: there is a cursor and none is in flight. */
export const canLoadMore = (p: ColumnPaging) => p.cursor !== null && !p.loading

export const pageStarted = (p: ColumnPaging): ColumnPaging => ({ ...p, loading: true, error: null })

/** Appends a page's new cards (skipping any already shown) and moves to its cursor. */
export function pageLoaded(column: PageableColumn, p: ColumnPaging, cards: BoardCardModel[], nextCursor: string | null): ColumnPaging {
  const seen = new Set([...column.cards, ...p.extra].map((c) => c.id))
  const fresh: BoardCardModel[] = []
  for (const card of cards) {
    if (seen.has(card.id)) continue
    seen.add(card.id)
    fresh.push(card)
  }
  return { extra: [...p.extra, ...fresh], cursor: nextCursor, loading: false, error: null }
}

/** The request failed: nothing appended, the SAME cursor kept for a retry. */
export const pageFailed = (p: ColumnPaging, error: PageError): ColumnPaging => ({ ...p, loading: false, error })

const GENERIC = "More cards couldn't be loaded."

/** A page failure as shown in the column. Never a permission code or other server internals beyond its message. */
export function pageErrorOf(error: unknown): PageError {
  const e = error as { status?: unknown; code?: unknown; detail?: unknown } | null
  if (e && e.code === 'invalid_cursor') return { message: 'This column has changed since it was loaded.', reloadBoard: true }
  if (e && e.status === 403) return { message: "You don't have access to these cards.", reloadBoard: false }
  const detail = e && typeof e.detail === 'string' && e.detail.trim() ? e.detail : GENERIC
  return { message: detail, reloadBoard: false }
}

/** A cancelled request (AbortSignal: board switch, unmount): not an error to show. */
export const isCancelled = (error: unknown) => {
  const e = error as { code?: unknown; name?: unknown } | null
  return e?.code === 'aborted' || e?.name === 'AbortError'
}

/** The request was cancelled (board switch, unmount): back to idle, no error, same cursor. */
export const pageCancelled = (p: ColumnPaging): ColumnPaging => ({ ...p, loading: false })

/** Every card the column shows: the overview's, then the loaded pages', in server order. */
export const columnCards = (column: PageableColumn, p: ColumnPaging): BoardCardModel[] => (p.extra.length ? [...column.cards, ...p.extra] : column.cards)

/** Matching cards not shown yet, from the server count (0 if new leads made the count stale). */
export const remainingCount = (count: number, shown: number) => Math.max(0, count - shown)

/**
 * The identity of one board snapshot: company, board, filters and the overview fetch. Paging
 * state belongs to exactly one snapshot; a page answer for another snapshot is discarded, so an
 * old board's or old filters' cards can never land on the current board.
 */
export const pagingGeneration = (companyId: string, boardId: string, filterKey: string, overviewUpdatedAt: number) =>
  JSON.stringify([companyId, boardId, filterKey, overviewUpdatedAt])

/** Paging state for every column of one snapshot. */
export interface BoardPagingState {
  generation: string
  columns: Record<string, ColumnPaging>
}

export const emptyBoardPaging: BoardPagingState = { generation: '', columns: {} }

/** The columns' state for `generation`: empty when the stored state belongs to another snapshot. */
export const columnsFor = (state: BoardPagingState, generation: string): Record<string, ColumnPaging> =>
  state.generation === generation ? state.columns : {}

/**
 * Applies `change` to one column of `generation`. `startNew` (a request starting) replaces state
 * from another snapshot; otherwise (an answer arriving) a state of another snapshot is left
 * untouched, which drops answers for an old board, old filters or an old overview.
 */
export function updateColumn(
  state: BoardPagingState, generation: string, columnId: string, column: PageableColumn,
  change: (p: ColumnPaging) => ColumnPaging, startNew = false,
): BoardPagingState {
  if (state.generation !== generation && !startNew) return state
  const columns = state.generation === generation ? state.columns : {}
  return { generation, columns: { ...columns, [columnId]: change(pagingOf(column, columns[columnId])) } }
}
