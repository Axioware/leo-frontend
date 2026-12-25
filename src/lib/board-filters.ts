/**
 * D2.1d: the API-mode board's search and filters, as plain state, and the one BoardQuery they make.
 *
 * Only what D2.0 supports and the existing toolbar can show: search (q), Temp (temperature), Date
 * lead created (created_after / created_before) and Tags (tag). Vendor and channel exist on the
 * backend but have no list endpoints, so they are not offered (D2.1a Q1). Every value is checked
 * here against the backend's own rules (apps/leads/board.py parse_params, mirrored in
 * board-query.ts); a value the backend would refuse is reported, never trimmed or swapped.
 *
 * Pure: no React, no clock unless one is passed in. Relative imports only (Node tests load it).
 */
import {
  BOARD_TEMPERATURES, BoardQueryError, MAX_VALUES, createdRangeToQuery, normalizeSearch,
  type BoardQuery, type BoardTemperatureFilter, type CreatedFilterValue, type InclusiveRange,
} from './board-query.ts'

/** How long typing must pause before a search is sent. */
export const SEARCH_DEBOUNCE_MS = 300

export const TEMPERATURE_OPTIONS: { id: BoardTemperatureFilter; label: string }[] = [
  { id: 'hot', label: 'Hot' }, { id: 'warm', label: 'Warm' }, { id: 'cold', label: 'Cold' }, { id: 'none', label: 'None' },
]

/** "Date lead created", resolved once when chosen: the choice and the exact bounds sent. */
export interface CreatedSelection {
  value: CreatedFilterValue
  /** Inclusive, local time with its offset. */
  createdAfter: string
  /** Exclusive: local midnight after the last day, with its offset. */
  createdBefore: string
}

/** The filters in force. `search` is the applied (debounced, valid, trimmed) text. */
export interface ApiBoardFilters {
  search: string
  temperatures: BoardTemperatureFilter[]
  tags: string[]
  created: CreatedSelection | null
}

export const emptyApiFilters = (): ApiBoardFilters => ({ search: '', temperatures: [], tags: [], created: null })

export const hasApiFilters = (f: ApiBoardFilters) => f.search !== '' || f.temperatures.length > 0 || f.tags.length > 0 || f.created !== null

/**
 * The board query for these filters: only filters in force appear, in a canonical order, so the
 * same filters always give the same cache key, cursor binding and request.
 */
export function toBoardQuery(f: ApiBoardFilters): BoardQuery {
  const query: BoardQuery = {}
  if (f.search) query.q = f.search
  if (f.temperatures.length) query.temperatures = [...f.temperatures]
  if (f.tags.length) query.tags = [...f.tags]
  if (f.created) { query.createdAfter = f.created.createdAfter; query.createdBefore = f.created.createdBefore }
  return query
}

export type SearchCheck = { ok: true; text: string } | { ok: false; message: string }

/** The text to search for, or why the backend would refuse it (too long, too many words). */
export function checkSearch(raw: string): SearchCheck {
  try {
    return { ok: true, text: normalizeSearch(raw) }
  } catch (error) {
    if (error instanceof BoardQueryError) return { ok: false, message: error.message }
    throw error
  }
}

/** The chosen temperatures in the backend's order, without repeats; anything else is refused. */
export function chooseTemperatures(values: readonly string[]): BoardTemperatureFilter[] {
  for (const v of values) {
    if (!(BOARD_TEMPERATURES as readonly string[]).includes(v)) throw new BoardQueryError('temperature must be hot, warm, cold or none.')
  }
  return BOARD_TEMPERATURES.filter((t) => values.includes(t))
}

/** The chosen tag ids, sorted and without repeats; more than the backend accepts is refused. */
export function chooseTags(values: readonly string[]): string[] {
  const ids = [...new Set(values)].sort()
  if (ids.length > MAX_VALUES) throw new BoardQueryError(`Choose at most ${MAX_VALUES} tags.`)
  return ids
}

/**
 * Resolves a "Date lead created" choice against `now` (the real time, not the demo clock) into the
 * backend's bounds. Throws BoardQueryError for an invalid or backwards range.
 */
export function resolveCreated(
  value: CreatedFilterValue,
  resolve: (value: CreatedFilterValue, now: Date) => InclusiveRange,
  now: Date,
): CreatedSelection {
  const bounds = createdRangeToQuery(resolve(value, now))
  return { value, createdAfter: bounds.createdAfter as string, createdBefore: bounds.createdBefore as string }
}
