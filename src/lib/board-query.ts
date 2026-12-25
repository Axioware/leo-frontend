/**
 * D2.1a: the query string of the D2.0 board endpoints, built and validated on the client so a
 * request the backend would refuse (400) is never sent. Mirrors apps/leads/board.py
 * (parse_params, FILTER_PARAMS, MULTI_PARAMS, MAX_VALUES, MAX_Q, MAX_WORDS, MAX_CURSOR,
 * TEMPERATURES, SORTS).
 *
 * Pure: no React, no app state, no clock unless one is passed in.
 * Relative imports only: this module is also loaded by the Node test runner.
 */

export const BOARD_PAGE_SIZE = 50
export const MAX_Q = 100
export const MAX_WORDS = 10
export const MAX_VALUES = 20
export const MAX_CURSOR = 512

/** D2.0 supports exactly one sort. Pinned and other sorts are D2.3. */
export const BOARD_SORTS = ['newest'] as const
export type BoardSortKey = (typeof BOARD_SORTS)[number]

export const BOARD_TEMPERATURES = ['hot', 'warm', 'cold', 'none'] as const
export type BoardTemperatureFilter = (typeof BOARD_TEMPERATURES)[number]

/**
 * The filters D2.0 supports. Owner, team, deal type and saved filters do not exist on the
 * backend yet, so they are not representable here.
 */
export interface BoardQuery {
  q?: string
  vendors?: string[]
  channels?: string[]
  tags?: string[]
  temperatures?: BoardTemperatureFilter[]
  /** ISO 8601 instant with an offset, inclusive. */
  createdAfter?: string
  /** ISO 8601 instant with an offset, exclusive. */
  createdBefore?: string
  sort?: BoardSortKey
}

/** Overview requests take no cursor; column and hand-off pages may. */
export type BoardRequestKind = 'overview' | 'column'

export type BoardQueryErrorCode = 'invalid_filter' | 'invalid_sort' | 'invalid_cursor'

/** A query the backend would refuse. Codes match the backend's 400 codes. */
export class BoardQueryError extends Error {
  readonly code: BoardQueryErrorCode

  constructor(message: string, code: BoardQueryErrorCode = 'invalid_filter') {
    super(message)
    this.name = 'BoardQueryError'
    this.code = code
  }
}

const QUERY_KEYS = new Set(['q', 'vendors', 'channels', 'tags', 'temperatures', 'createdAfter', 'createdBefore', 'sort'])
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}:\d{2})$/

function ids(values: unknown, name: string): string[] {
  if (values === undefined) return []
  if (!Array.isArray(values)) throw new BoardQueryError(`${name} must be a list of ids.`)
  if (values.length > MAX_VALUES) throw new BoardQueryError(`At most ${MAX_VALUES} ${name} values.`)
  for (const v of values) if (typeof v !== 'string' || !UUID.test(v)) throw new BoardQueryError(`${name} must be an id.`)
  return values as string[]
}

function instant(value: unknown, name: string): string | null {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string' || !INSTANT.test(value) || Number.isNaN(Date.parse(value))) {
    throw new BoardQueryError(`${name} must be an ISO 8601 date and time with a time zone offset.`)
  }
  return value
}

/** The trimmed search text, or a BoardQueryError past the backend's limits. */
export function normalizeSearch(raw: string | undefined): string {
  const text = (raw ?? '').trim()
  if (text.length > MAX_Q) throw new BoardQueryError(`Search is limited to ${MAX_Q} characters.`)
  if (text !== '' && text.split(/\s+/).length > MAX_WORDS) throw new BoardQueryError(`Search is limited to ${MAX_WORDS} words.`)
  return text
}

/**
 * The query string ('' or '?a=b&...') for a board request. Repeated values keep their order;
 * parameters always appear in the same order, so equal queries give equal strings. Throws
 * BoardQueryError for anything the backend would refuse, including unknown filters (nothing
 * unsupported is ever sent silently) and a cursor on an overview request.
 */
export function buildBoardQuery(query: BoardQuery = {}, kind: BoardRequestKind = 'overview', cursor?: string | null): string {
  const unknown = Object.keys(query).filter((k) => !QUERY_KEYS.has(k)).sort()
  if (unknown.length) throw new BoardQueryError(`Unsupported board filter(s): ${unknown.join(', ')}.`)

  const params = new URLSearchParams()
  const q = normalizeSearch(query.q)
  if (q) params.append('q', q)
  for (const v of ids(query.vendors, 'vendor')) params.append('vendor', v)
  for (const v of ids(query.channels, 'channel')) params.append('channel', v)
  for (const v of ids(query.tags, 'tag')) params.append('tag', v)

  const temps = query.temperatures ?? []
  if (!Array.isArray(temps)) throw new BoardQueryError('temperature must be a list.')
  if (temps.length > MAX_VALUES) throw new BoardQueryError(`At most ${MAX_VALUES} temperature values.`)
  for (const t of temps) {
    if (!(BOARD_TEMPERATURES as readonly string[]).includes(t)) throw new BoardQueryError('temperature must be hot, warm, cold or none.')
    params.append('temperature', t)
  }

  const after = instant(query.createdAfter, 'created_after')
  const before = instant(query.createdBefore, 'created_before')
  if (after && before && Date.parse(after) >= Date.parse(before)) {
    throw new BoardQueryError('created_after must be earlier than created_before.')
  }
  if (after) params.append('created_after', after)
  if (before) params.append('created_before', before)

  if (query.sort !== undefined) {
    if (!(BOARD_SORTS as readonly string[]).includes(query.sort)) {
      throw new BoardQueryError(`Unsupported sort. Supported: ${BOARD_SORTS.join(', ')}.`, 'invalid_sort')
    }
    params.append('sort', query.sort)
  }

  if (cursor !== undefined && cursor !== null) {
    if (kind === 'overview') throw new BoardQueryError('An overview request takes no cursor.', 'invalid_cursor')
    if (typeof cursor !== 'string' || cursor === '' || cursor.length > MAX_CURSOR) {
      throw new BoardQueryError('The cursor is not valid.', 'invalid_cursor')
    }
    params.append('cursor', cursor)
  }

  // URLSearchParams percent-encodes '+' (a time zone offset) as %2B; the backend requires that.
  const out = params.toString()
  return out ? `?${out}` : ''
}

/**
 * A stable key for the filters alone (no cursor), for cache keys and for discarding cursors when
 * filters change. Validates like buildBoardQuery.
 */
export function boardFilterKey(query: BoardQuery = {}): string {
  return buildBoardQuery(query, 'overview')
}

// --- "Date lead created" --------------------------------------------------------------------

/** A resolved, inclusive local date range, as the app's date-range presets produce. */
export interface InclusiveRange {
  start: Date
  /** Inclusive: typically the last millisecond of the last day (endOfDay). */
  end: Date
}

/** The app's serialized date filter value (see lib/date-ranges.ts RangeValue). */
export interface CreatedFilterValue {
  preset: string
  from?: number
  to?: number
}

/** Resolves a filter value against a reference time (lib/date-ranges.ts resolveRangeValue fits). */
export type RangeResolver = (value: CreatedFilterValue, now: Date) => InclusiveRange

const pad = (n: number, width = 2) => String(Math.abs(n)).padStart(width, '0')

/**
 * An ISO 8601 instant in the runtime's LOCAL time with its numeric offset, for example
 * 2026-12-25T00:00:00.000+05:00 (Z is never used, so the offset is always explicit).
 */
export function toOffsetIso(date: Date): string {
  if (Number.isNaN(date.getTime())) throw new BoardQueryError('Not a valid date.')
  const offset = -date.getTimezoneOffset()
  const sign = offset >= 0 ? '+' : '-'
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}` +
    `${sign}${pad(Math.trunc(offset / 60))}:${pad(offset % 60)}`
  )
}

/**
 * The backend's bounds for an inclusive local day range: created_after = the start (inclusive),
 * created_before = local midnight AFTER the end's day (exclusive). Built with the Date
 * constructor, so a daylight-saving change inside the range still lands on midnight.
 */
export function createdRangeToQuery(range: InclusiveRange): Pick<BoardQuery, 'createdAfter' | 'createdBefore'> {
  const { start, end } = range
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) throw new BoardQueryError('Not a valid date range.')
  if (end.getTime() < start.getTime()) throw new BoardQueryError('The date range ends before it starts.')
  const exclusive = new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1)
  return { createdAfter: toOffsetIso(start), createdBefore: toOffsetIso(exclusive) }
}

/**
 * The "Date lead created" filter as backend bounds, resolved against the REAL current time
 * (`now` defaults to new Date(); never the demo clock). `resolve` turns the preset into a range,
 * so tests can inject both. null means no date filter.
 */
export function createdFilterToQuery(
  value: CreatedFilterValue | null | undefined,
  resolve: RangeResolver,
  now: Date = new Date(),
): Pick<BoardQuery, 'createdAfter' | 'createdBefore'> {
  if (!value) return {}
  return createdRangeToQuery(resolve(value, now))
}
