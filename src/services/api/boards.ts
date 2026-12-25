/**
 * D2.1a: the Kanban board reads (backend D2.0) and the support lists a board page needs.
 *
 *   GET /companies/{cid}/boards/                                   listBoards
 *   GET /companies/{cid}/boards/{bid}/view/                        fetchBoardView
 *   GET /companies/{cid}/boards/{bid}/columns/{stage_id}/cards/    fetchColumnPage
 *   GET /companies/{cid}/boards/{bid}/columns/handoff/cards/       fetchHandoffPage
 *   GET /companies/{cid}/tags/                                     listTags
 *
 * Every function takes the GET function to use as its first argument: the app passes
 * `apiClient.get` (services/api/client.ts), so requests go through the one session (token,
 * shared refresh, single retry) and the caller's AbortSignal. Nothing here authenticates,
 * refreshes or retries on its own, and a failed request is never replaced by other data.
 *
 * Relative imports only: this module is also loaded by the Node test runner, which cannot load
 * client.ts (it reads Vite's import.meta.env). That is why `get` is passed in rather than imported.
 */
import { buildBoardQuery, type BoardQuery } from '../../lib/board-query.ts'
import { HANDOFF_COLUMN, type ApiTag, type BoardKind, type BoardListItem, type BoardView, type ColumnPage } from '../../types/api/board.ts'

/** The shape of apiClient.get. */
export type BoardGetter = <T>(path: string, signal?: AbortSignal) => Promise<T>

/** `/companies/{id}` + path: the same convention as client.ts companyPath(). */
const companyScoped = (companyId: string, path: string) => `/companies/${encodeURIComponent(companyId)}${path}`
const segment = (value: string) => encodeURIComponent(value)

export const boardListPath = (companyId: string) => companyScoped(companyId, '/boards/')
export const tagListPath = (companyId: string) => companyScoped(companyId, '/tags/')

export const boardViewPath = (companyId: string, boardId: string, query: BoardQuery = {}) =>
  companyScoped(companyId, `/boards/${segment(boardId)}/view/${buildBoardQuery(query, 'overview')}`)

export const columnPagePath = (companyId: string, boardId: string, stageId: string, query: BoardQuery = {}, cursor?: string | null) =>
  companyScoped(companyId, `/boards/${segment(boardId)}/columns/${segment(stageId)}/cards/${buildBoardQuery(query, 'column', cursor)}`)

export const handoffPagePath = (companyId: string, boardId: string, query: BoardQuery = {}, cursor?: string | null) =>
  companyScoped(companyId, `/boards/${segment(boardId)}/columns/${HANDOFF_COLUMN}/cards/${buildBoardQuery(query, 'column', cursor)}`)

/** The boards the member may see (only the kinds their pipeline permissions allow). */
export function listBoards(get: BoardGetter, companyId: string, signal?: AbortSignal): Promise<BoardListItem[]> {
  return get<BoardListItem[]>(boardListPath(companyId), signal)
}

/** The whole board: tabs, columns with counts and first 50 cards, the hand-off, header total. */
export function fetchBoardView(get: BoardGetter, companyId: string, boardId: string, query: BoardQuery = {}, signal?: AbortSignal): Promise<BoardView> {
  return get<BoardView>(boardViewPath(companyId, boardId, query), signal)
}

/** The next 50 cards of one regular column, after `cursor` (a column's next_cursor). */
export function fetchColumnPage(
  get: BoardGetter, companyId: string, boardId: string, stageId: string, query: BoardQuery = {}, cursor?: string | null, signal?: AbortSignal,
): Promise<ColumnPage> {
  if (stageId === HANDOFF_COLUMN) throw new Error('Use fetchHandoffPage for the hand-off column.')
  return get<ColumnPage>(columnPagePath(companyId, boardId, stageId, query, cursor), signal)
}

/** The next 50 hand-off cards (Operations deals shown on Sales Active Leads), after `cursor`. */
export function fetchHandoffPage(
  get: BoardGetter, companyId: string, boardId: string, query: BoardQuery = {}, cursor?: string | null, signal?: AbortSignal,
): Promise<ColumnPage> {
  return get<ColumnPage>(handoffPagePath(companyId, boardId, query, cursor), signal)
}

/** The company's lead tags by name (a plain list): the options of the Tags filter. */
export function listTags(get: BoardGetter, companyId: string, signal?: AbortSignal): Promise<ApiTag[]> {
  return get<ApiTag[]>(tagListPath(companyId), signal)
}

/**
 * The board a page opens: the requested one if it is in the list and of this kind, otherwise the
 * first board of the kind by position. The list's own order is NOT used: the backend orders it by
 * kind, then position, so "operations" boards come before "sales" ones. null: the member may see
 * no board of this kind.
 */
export function chooseBoard(boards: BoardListItem[], kind: BoardKind, requestedId?: string | null): BoardListItem | null {
  const own = boards.filter((b) => b.kind === kind)
  if (requestedId) {
    const requested = own.find((b) => b.id === requestedId)
    if (requested) return requested
  }
  return [...own].sort((a, b) => a.position - b.position || a.name.localeCompare(b.name))[0] ?? null
}
