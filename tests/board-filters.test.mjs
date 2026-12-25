// D2.1d board search and filters: the backend's limits, exact serialization of q / temperature /
// tag / created_after / created_before, canonical keys, and day bounds across midnight and
// daylight-saving changes.
// Run: npm run test:board
//
// A time zone WITH daylight saving, so a range across a clock change is exercised. Set before any
// Date is created (each node --test file runs in its own process).
process.env.TZ = 'America/New_York'

import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  SEARCH_DEBOUNCE_MS, TEMPERATURE_OPTIONS, checkSearch, chooseTags, chooseTemperatures, emptyApiFilters, hasApiFilters, resolveCreated, toBoardQuery,
} from '../src/lib/board-filters.ts'
import { BoardQueryError, MAX_Q, MAX_VALUES, MAX_WORDS, boardFilterKey, buildBoardQuery } from '../src/lib/board-query.ts'
import { boardViewPath, columnPagePath, handoffPagePath } from '../src/services/api/boards.ts'

const CID = '11111111-1111-4111-8111-111111111111'
const BID = '22222222-2222-4222-8222-222222222222'
const SID = '33333333-3333-4333-8333-333333333333'
const T1 = 'aaaaaaaa-0000-4000-8000-000000000001'
const T2 = 'aaaaaaaa-0000-4000-8000-000000000002'
const with_ = (over) => ({ ...emptyApiFilters(), ...over })
const qs = (filters, kind = 'overview', cursor) => buildBoardQuery(toBoardQuery(filters), kind, cursor)
const params = (search) => [...new URLSearchParams(search)]

/** A resolver shaped like lib/date-ranges resolveRangeValue: inclusive local day ranges. */
const resolve = (value, now) => {
  const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const endOf = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)
  if (value.preset === 'today') return { start: day(now), end: endOf(now) }
  if (value.preset === 'custom') return { start: day(new Date(value.from)), end: endOf(new Date(value.to)) }
  if (value.preset === 'backwards') return { start: endOf(now), end: day(now) }
  throw new Error(`unknown preset ${value.preset}`)
}

// --- search -------------------------------------------------------------------------------------

test('search: the trimmed text is sent as q; blank sends nothing', () => {
  assert.equal(qs(with_({ search: 'maple st' })), '?q=maple+st')
  assert.deepEqual(params(qs(with_({ search: '555-0100' }))), [['q', '555-0100']])
  assert.deepEqual(checkSearch('  Maple  '), { ok: true, text: 'Maple' })
  assert.deepEqual(checkSearch('   '), { ok: true, text: '' })
  assert.equal(qs(with_({ search: '' })), '', 'no q at all')
  assert.equal(hasApiFilters(with_({ search: '' })), false)
})

test('search: past the backend limits it is refused with a reason, never truncated', () => {
  assert.deepEqual(checkSearch('x'.repeat(MAX_Q)), { ok: true, text: 'x'.repeat(MAX_Q) })
  const long = checkSearch('x'.repeat(MAX_Q + 1))
  assert.equal(long.ok, false)
  assert.match(long.message, /100 characters/)
  const words = (n) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ')
  assert.equal(checkSearch(words(MAX_WORDS)).ok, true)
  const many = checkSearch(words(MAX_WORDS + 1))
  assert.equal(many.ok, false)
  assert.match(many.message, /10 words/)
  assert.ok(SEARCH_DEBOUNCE_MS >= 200 && SEARCH_DEBOUNCE_MS <= 500, 'a modest pause')
})

// --- temperature --------------------------------------------------------------------------------

test('temperature: each backend value is sent as itself; several repeat the parameter', () => {
  assert.deepEqual(TEMPERATURE_OPTIONS.map((o) => o.id), ['hot', 'warm', 'cold', 'none'])
  for (const t of ['hot', 'warm', 'cold', 'none']) assert.equal(qs(with_({ temperatures: chooseTemperatures([t]) })), `?temperature=${t}`)
  assert.equal(qs(with_({ temperatures: chooseTemperatures(['none', 'hot', 'hot']) })), '?temperature=hot&temperature=none', 'canonical order, no repeats')
  assert.throws(() => chooseTemperatures(['lukewarm']), BoardQueryError, 'nothing else is mapped to a supported value')
  assert.equal(qs(with_({ temperatures: chooseTemperatures([]) })), '', 'cleared: no temperature')
})

// --- tags ---------------------------------------------------------------------------------------

test('tags: ids repeat the tag parameter, sorted; more than the backend accepts is refused', () => {
  assert.equal(qs(with_({ tags: chooseTags([T2, T1, T2]) })), `?tag=${T1}&tag=${T2}`)
  const max = Array.from({ length: MAX_VALUES }, (_, i) => `aaaaaaaa-0000-4000-8000-${String(i).padStart(12, '0')}`)
  assert.equal(chooseTags(max).length, MAX_VALUES)
  assert.throws(() => chooseTags([...max, 'bbbbbbbb-0000-4000-8000-000000000001']), /at most 20 tags/)
  assert.equal(qs(with_({ tags: chooseTags([]) })), '', 'cleared: no tag')
  assert.throws(() => qs(with_({ tags: ['not-a-uuid'] })), BoardQueryError, 'labels are never sent as ids')
})

// --- date lead created --------------------------------------------------------------------------

test('created: inclusive local midnight start, exclusive next-midnight end, explicit offsets', () => {
  const now = new Date(2026, 11, 25, 15, 30) // 25 Dec 2026, EST (-05:00)
  const sel = resolveCreated({ preset: 'today' }, resolve, now)
  assert.equal(sel.createdAfter, '2026-12-25T00:00:00.000-05:00')
  assert.equal(sel.createdBefore, '2026-12-26T00:00:00.000-05:00', 'the end day is included through midnight, excluded after')
  assert.deepEqual(params(qs(with_({ created: sel }))), [['created_after', sel.createdAfter], ['created_before', sel.createdBefore]])
  assert.match(qs(with_({ created: sel })), /created_after=2026-12-25T00%3A00%3A00.000-05%3A00/)
})

test('created: just before and after midnight resolve to the right local day', () => {
  const lateNight = resolveCreated({ preset: 'today' }, resolve, new Date(2026, 11, 25, 23, 59, 59, 999))
  assert.equal(lateNight.createdAfter, '2026-12-25T00:00:00.000-05:00')
  const justAfter = resolveCreated({ preset: 'today' }, resolve, new Date(2026, 11, 26, 0, 0, 0, 0))
  assert.equal(justAfter.createdAfter, '2026-12-26T00:00:00.000-05:00', 'never the UTC day (05:00Z)')
})

test('created: ranges across daylight-saving changes keep local midnight and switch offset', () => {
  // US clocks go forward on 8 Mar 2026 and back on 1 Nov 2026.
  const spring = resolveCreated({ preset: 'custom', from: new Date(2026, 2, 7).getTime(), to: new Date(2026, 2, 8).getTime() }, resolve, new Date(2026, 2, 20))
  assert.equal(spring.createdAfter, '2026-03-07T00:00:00.000-05:00')
  assert.equal(spring.createdBefore, '2026-03-09T00:00:00.000-04:00')
  const autumn = resolveCreated({ preset: 'custom', from: new Date(2026, 10, 1).getTime(), to: new Date(2026, 10, 1).getTime() }, resolve, new Date(2026, 10, 20))
  assert.equal(autumn.createdAfter, '2026-11-01T00:00:00.000-04:00')
  assert.equal(autumn.createdBefore, '2026-11-02T00:00:00.000-05:00', 'a 25-hour day, still whole')
})

test('created: invalid or backwards ranges are refused before any request', () => {
  assert.throws(() => resolveCreated({ preset: 'backwards' }, resolve, new Date(2026, 11, 25)), /ends before it starts/)
  assert.throws(() => resolveCreated({ preset: 'custom', from: Number.NaN, to: Number.NaN }, resolve, new Date(2026, 11, 25)), /Not a valid date range/)
  assert.equal(qs(with_({ created: null })), '', 'cleared: neither bound')
})

// --- combined -----------------------------------------------------------------------------------

test('all filters combine into one query, the same for the overview and every page', () => {
  const created = resolveCreated({ preset: 'today' }, resolve, new Date(2026, 11, 25, 9))
  const f = with_({ search: 'maple', temperatures: ['hot', 'cold'], tags: [T1], created })
  const overview = qs(f)
  assert.deepEqual(params(overview).map(([k]) => k), ['q', 'tag', 'temperature', 'temperature', 'created_after', 'created_before'])
  assert.equal(boardViewPath(CID, BID, toBoardQuery(f)), `/companies/${CID}/boards/${BID}/view/${overview}`)
  assert.equal(columnPagePath(CID, BID, SID, toBoardQuery(f), 'c1'), `/companies/${CID}/boards/${BID}/columns/${SID}/cards/${overview}&cursor=c1`)
  assert.equal(handoffPagePath(CID, BID, toBoardQuery(f), 'h1'), `/companies/${CID}/boards/${BID}/columns/handoff/cards/${overview}&cursor=h1`)
  assert.equal(hasApiFilters(f), true)
  assert.equal(hasApiFilters(emptyApiFilters()), false)
  assert.equal(qs(emptyApiFilters()), '', 'cleared: the unfiltered board')
})

test('equal filters give equal keys; any change gives a new key (so cursors never cross queries)', () => {
  const a = with_({ temperatures: chooseTemperatures(['cold', 'hot']), tags: chooseTags([T2, T1]) })
  const b = with_({ temperatures: chooseTemperatures(['hot', 'cold']), tags: chooseTags([T1, T2]) })
  assert.equal(boardFilterKey(toBoardQuery(a)), boardFilterKey(toBoardQuery(b)))
  assert.notEqual(boardFilterKey(toBoardQuery(a)), boardFilterKey(toBoardQuery({ ...a, search: 'x' })))
  assert.notEqual(boardFilterKey(toBoardQuery(a)), boardFilterKey(toBoardQuery({ ...a, tags: [T1] })))
  assert.deepEqual(Object.keys(toBoardQuery(emptyApiFilters())), [], 'no empty filters, no sort beyond the default')
})
