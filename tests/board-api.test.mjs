// D2.1a board API tests: query building and limits, date bounds, API paths, the card adapter,
// and one pass through the real session (token header, AbortSignal, error shape).
// Run: npm run test:board   (Node 24 loads the real TypeScript modules by stripping their types)
//
// A fixed time zone with a POSITIVE offset, so the '+' of an offset (encoded %2B) is exercised.
// Set before any Date is created; board-query.ts reads no clock at import time.
process.env.TZ = 'Asia/Karachi' // UTC+05:00, no daylight saving

import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  BOARD_SORTS, BoardQueryError, MAX_CURSOR, MAX_Q, MAX_VALUES, MAX_WORDS, boardFilterKey, buildBoardQuery,
  createdFilterToQuery, createdRangeToQuery, normalizeSearch, toOffsetIso,
} from '../src/lib/board-query.ts'
import {
  boardViewPath, chooseBoard, columnPagePath, fetchBoardView, fetchColumnPage, fetchHandoffPage, handoffPagePath, listBoards, listTags,
} from '../src/services/api/boards.ts'
import { API_CARD_FIELDS, adaptBoardCard, adaptBoardCards, adaptTemperature, supportedCardFields } from '../src/lib/board-adapter.ts'
import { HANDOFF_COLUMN } from '../src/types/api/board.ts'
import { createSession } from '../src/services/api/session.ts'
import { ApiError } from '../src/services/api/errors.ts'

const CID = '11111111-1111-4111-8111-111111111111'
const BID = '22222222-2222-4222-8222-222222222222'
const SID = '33333333-3333-4333-8333-333333333333'
const V1 = 'aaaaaaaa-0000-4000-8000-000000000001'
const V2 = 'aaaaaaaa-0000-4000-8000-000000000002'
const C1 = 'cccccccc-0000-4000-8000-000000000001'
const T1 = 'dddddddd-0000-4000-8000-000000000001'
const T2 = 'dddddddd-0000-4000-8000-000000000002'

const params = (qs) => new URLSearchParams(qs.startsWith('?') ? qs.slice(1) : qs)
const rejects = (fn, code = 'invalid_filter') => assert.throws(fn, (e) => e instanceof BoardQueryError && e.code === code)

/** A recording stand-in for apiClient.get. */
function fakeGet(answer = {}) {
  const calls = []
  const get = async (path, signal) => { calls.push({ path, signal }); return typeof answer === 'function' ? answer(path) : answer }
  return { get, calls }
}

// --- query building -------------------------------------------------------------------------

test('no filters: an empty query string', () => {
  assert.equal(buildBoardQuery(), '')
  assert.equal(buildBoardQuery({}, 'column'), '')
  assert.equal(buildBoardQuery({ q: '   ' }), '', 'blank search is not sent')
})

test('every supported parameter, in a fixed order, with repeatable values kept in order', () => {
  const qs = buildBoardQuery({
    sort: 'newest', createdBefore: '2026-12-26T00:00:00.000+05:00', createdAfter: '2026-12-01T00:00:00.000+05:00',
    temperatures: ['warm', 'none'], tags: [T2, T1], channels: [C1], vendors: [V2, V1], q: '  Jane Doe  ',
  }, 'column', 'abc:def')
  const p = params(qs)
  assert.deepEqual([...p.keys()], ['q', 'vendor', 'vendor', 'channel', 'tag', 'tag', 'temperature', 'temperature', 'created_after', 'created_before', 'sort', 'cursor'])
  assert.equal(p.get('q'), 'Jane Doe', 'trimmed')
  assert.deepEqual(p.getAll('vendor'), [V2, V1], 'order preserved, not sorted')
  assert.deepEqual(p.getAll('tag'), [T2, T1])
  assert.deepEqual(p.getAll('temperature'), ['warm', 'none'])
  assert.equal(p.get('cursor'), 'abc:def')
})

test("a time zone offset's '+' is sent as %2B (never a literal '+', which would mean a space)", () => {
  const qs = buildBoardQuery({ createdAfter: '2026-12-01T00:00:00.000+05:00', createdBefore: '2026-12-02T00:00:00-03:30' })
  assert.match(qs, /created_after=2026-12-01T00%3A00%3A00\.000%2B05%3A00/)
  assert.match(qs, /created_before=2026-12-02T00%3A00%3A00-03%3A30/)
  assert.ok(!qs.includes('+'))
  assert.equal(params(qs).get('created_after'), '2026-12-01T00:00:00.000+05:00', 'round-trips exactly')
})

test('search spaces and symbols are encoded; the search is trimmed', () => {
  const qs = buildBoardQuery({ q: '\t 123 Main St & 4th +1 \n' })
  assert.equal(params(qs).get('q'), '123 Main St & 4th +1')
  assert.ok(qs.includes('%26') && qs.includes('%2B1'))
})

test('search limits match the backend (100 characters, 10 words, after trimming)', () => {
  assert.equal(normalizeSearch(` ${'a'.repeat(MAX_Q)} `), 'a'.repeat(MAX_Q))
  rejects(() => buildBoardQuery({ q: 'a'.repeat(MAX_Q + 1) }))
  assert.equal(normalizeSearch(Array(MAX_WORDS).fill('w').join('  ')).split(/\s+/).length, MAX_WORDS)
  rejects(() => buildBoardQuery({ q: Array(MAX_WORDS + 1).fill('w').join(' ') }))
})

test('repeatable filters: at most 20 values each, and ids must be UUIDs', () => {
  const many = (n) => Array.from({ length: n }, (_, i) => `aaaaaaaa-0000-4000-8000-${String(i).padStart(12, '0')}`)
  assert.equal(params(buildBoardQuery({ tags: many(MAX_VALUES) })).getAll('tag').length, MAX_VALUES)
  rejects(() => buildBoardQuery({ tags: many(MAX_VALUES + 1) }))
  rejects(() => buildBoardQuery({ vendors: ['Acme Mailers'] }), 'invalid_filter') // a name, not an id
  rejects(() => buildBoardQuery({ channels: [''] }))
  rejects(() => buildBoardQuery({ tags: T1 })) // not a list
  rejects(() => buildBoardQuery({ temperatures: Array(MAX_VALUES + 1).fill('hot') }))
})

test('temperature must be hot, warm, cold or none', () => {
  assert.deepEqual(params(buildBoardQuery({ temperatures: ['hot', 'warm', 'cold', 'none'] })).getAll('temperature'), ['hot', 'warm', 'cold', 'none'])
  rejects(() => buildBoardQuery({ temperatures: ['boiling'] }))
  rejects(() => buildBoardQuery({ temperatures: [''] }))
})

test('only the Newest first sort exists; anything else is refused as invalid_sort', () => {
  assert.deepEqual([...BOARD_SORTS], ['newest'])
  assert.equal(buildBoardQuery({ sort: 'newest' }), '?sort=newest')
  for (const sort of ['temp', 'open', 'touch', 'updated', 'task', 'oldest', '']) rejects(() => buildBoardQuery({ sort }), 'invalid_sort')
})

test('unsupported filters are refused, never silently dropped or sent', () => {
  for (const key of ['owners', 'teams', 'dealTypes', 'savedFilter', 'search', 'cursor', 'page']) {
    rejects(() => buildBoardQuery({ [key]: ['x'] }))
  }
})

test('an overview request never carries a cursor; column cursors are validated', () => {
  rejects(() => buildBoardQuery({}, 'overview', 'abc'), 'invalid_cursor')
  assert.equal(buildBoardQuery({}, 'overview', null), '', 'null means no cursor')
  assert.equal(buildBoardQuery({}, 'column', undefined), '')
  rejects(() => buildBoardQuery({}, 'column', ''), 'invalid_cursor')
  rejects(() => buildBoardQuery({}, 'column', 'x'.repeat(MAX_CURSOR + 1)), 'invalid_cursor')
  assert.equal(params(buildBoardQuery({}, 'column', 'x'.repeat(MAX_CURSOR))).get('cursor').length, MAX_CURSOR)
})

test('dates must carry an offset and created_after must be earlier than created_before', () => {
  rejects(() => buildBoardQuery({ createdAfter: '2026-12-01T00:00:00' }))
  rejects(() => buildBoardQuery({ createdAfter: '2026-12-01' }))
  rejects(() => buildBoardQuery({ createdBefore: 'yesterday' }))
  rejects(() => buildBoardQuery({ createdAfter: '2026-12-02T00:00:00Z', createdBefore: '2026-12-02T05:00:00+05:00' })) // equal instants
  assert.ok(buildBoardQuery({ createdAfter: '2026-12-01T00:00:00Z' }).includes('created_after=2026-12-01T00%3A00%3A00Z'))
})

test('the filter key ignores search whitespace and is stable for equal filters', () => {
  assert.equal(boardFilterKey({ q: ' jane ', temperatures: ['hot'] }), boardFilterKey({ temperatures: ['hot'], q: 'jane' }))
  assert.notEqual(boardFilterKey({ q: 'jane' }), boardFilterKey({ q: 'john' }))
})

// --- "Date lead created" ---------------------------------------------------------------------

test('toOffsetIso writes local time with an explicit numeric offset', () => {
  assert.equal(toOffsetIso(new Date(2026, 11, 25, 0, 0, 0, 0)), '2026-12-25T00:00:00.000+05:00')
  assert.equal(toOffsetIso(new Date(Date.UTC(2026, 11, 24, 19, 0, 0, 0))), '2026-12-25T00:00:00.000+05:00', 'same instant')
  assert.throws(() => toOffsetIso(new Date('nope')), BoardQueryError)
})

test('an inclusive day range becomes [start, next midnight): created_before is exclusive', () => {
  const range = { start: new Date(2026, 11, 1, 0, 0, 0, 0), end: new Date(2026, 11, 25, 23, 59, 59, 999) }
  assert.deepEqual(createdRangeToQuery(range), { createdAfter: '2026-12-01T00:00:00.000+05:00', createdBefore: '2026-12-26T00:00:00.000+05:00' })
  // A lead created at the last millisecond of the 25th is inside; midnight of the 26th is outside.
  const { createdAfter, createdBefore } = createdRangeToQuery(range)
  const inside = (ms) => ms >= Date.parse(createdAfter) && ms < Date.parse(createdBefore)
  assert.ok(inside(range.end.getTime()))
  assert.ok(!inside(new Date(2026, 11, 26).getTime()))
  assert.ok(inside(range.start.getTime()), 'created_after is inclusive')
  // Month and year ends roll over correctly.
  assert.equal(createdRangeToQuery({ start: new Date(2026, 11, 31), end: new Date(2026, 11, 31, 23, 59) }).createdBefore, '2027-01-01T00:00:00.000+05:00')
  assert.throws(() => createdRangeToQuery({ start: new Date(2026, 11, 2), end: new Date(2026, 11, 1) }), BoardQueryError)
})

test('the created filter resolves against the injected time, and defaults to the real clock (not the demo date)', () => {
  const seen = []
  const resolve = (value, now) => { seen.push({ value, now }); return { start: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29), end: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999) } }
  const injected = new Date(2027, 2, 15, 9, 30)
  assert.deepEqual(createdFilterToQuery({ preset: 'last-30' }, resolve, injected), { createdAfter: '2027-02-14T00:00:00.000+05:00', createdBefore: '2027-03-16T00:00:00.000+05:00' })
  assert.equal(seen[0].now, injected)

  const before = Date.now()
  createdFilterToQuery({ preset: 'last-30' }, resolve)
  const used = seen[1].now.getTime()
  assert.ok(used >= before && used <= Date.now(), 'the real current time, so never the fixed demo date')

  assert.deepEqual(createdFilterToQuery(null, resolve), {}, 'no filter')
  assert.equal(seen.length, 2, 'the resolver is not called without a value')
})

test('created bounds feed straight into the query string', () => {
  const bounds = createdRangeToQuery({ start: new Date(2026, 11, 25), end: new Date(2026, 11, 25, 23, 59, 59, 999) })
  const p = params(buildBoardQuery(bounds))
  assert.equal(p.get('created_after'), '2026-12-25T00:00:00.000+05:00')
  assert.equal(p.get('created_before'), '2026-12-26T00:00:00.000+05:00')
})

// --- API paths and service functions ---------------------------------------------------------

test('paths follow the D2.0 routes, company-scoped and relative to /api/v1', () => {
  assert.equal(boardViewPath(CID, BID), `/companies/${CID}/boards/${BID}/view/`)
  assert.equal(columnPagePath(CID, BID, SID), `/companies/${CID}/boards/${BID}/columns/${SID}/cards/`)
  assert.equal(handoffPagePath(CID, BID), `/companies/${CID}/boards/${BID}/columns/handoff/cards/`)
  assert.equal(HANDOFF_COLUMN, 'handoff')
})

test('path parameters are encoded, so an id can never change the route', () => {
  assert.equal(boardViewPath('a/b', '../x'), '/companies/a%2Fb/boards/..%2Fx/view/')
  assert.equal(columnPagePath(CID, BID, '?cursor=x'), `/companies/${CID}/boards/${BID}/columns/%3Fcursor%3Dx/cards/`)
})

test('every service function uses the given GET with the right path and passes the AbortSignal', async () => {
  const { get, calls } = fakeGet([])
  const signal = new AbortController().signal
  await listBoards(get, CID, signal)
  await fetchBoardView(get, CID, BID, { q: 'jane', temperatures: ['hot'] }, signal)
  await fetchColumnPage(get, CID, BID, SID, { q: 'jane' }, 'cur1', signal)
  await fetchHandoffPage(get, CID, BID, {}, 'cur2', signal)
  await listTags(get, CID, signal)
  assert.deepEqual(calls.map((c) => c.path), [
    `/companies/${CID}/boards/`,
    `/companies/${CID}/boards/${BID}/view/?q=jane&temperature=hot`,
    `/companies/${CID}/boards/${BID}/columns/${SID}/cards/?q=jane&cursor=cur1`,
    `/companies/${CID}/boards/${BID}/columns/handoff/cards/?cursor=cur2`,
    `/companies/${CID}/tags/`,
  ])
  assert.ok(calls.every((c) => c.signal === signal))
})

test('an invalid query is refused before any request is sent', async () => {
  const { get, calls } = fakeGet()
  assert.throws(() => fetchBoardView(get, CID, BID, { sort: 'temp' }), (e) => e.code === 'invalid_sort')
  assert.throws(() => fetchColumnPage(get, CID, BID, SID, { owners: ['x'] }), (e) => e.code === 'invalid_filter')
  assert.throws(() => fetchColumnPage(get, CID, BID, HANDOFF_COLUMN), /fetchHandoffPage/)
  assert.equal(calls.length, 0)
})

test('a failed request rejects with that error: nothing substitutes data', async () => {
  const failure = new ApiError('No such board.', 404, { code: 'board_not_found' })
  const get = async () => { throw failure }
  await assert.rejects(fetchBoardView(get, CID, BID), (e) => e === failure)
  await assert.rejects(fetchColumnPage(get, CID, BID, SID, {}, 'c'), (e) => e === failure)
})

test('through the real session: Bearer token, /api/v1 prefix, AbortSignal, encoded query, backend errors kept', async () => {
  const BASE = 'http://api.test'
  const seen = []
  const fetch = async (url, init) => {
    seen.push({ url, auth: init.headers.Authorization ?? null, signal: init.signal, method: init.method })
    if (url === `${BASE}/api/v1/auth/login/`) return new Response(JSON.stringify({ access: 'A1', refresh: 'R1' }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    if (url.includes('/columns/')) return new Response(JSON.stringify({ detail: 'The cursor is not valid for this column and these filters. Reload the column.', code: 'invalid_cursor' }), { status: 400, headers: { 'Content-Type': 'application/json' } })
    return new Response(JSON.stringify({ board: { id: BID }, columns: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }
  const session = createSession({ baseUrl: BASE, fetch, storage: null, channel: () => null })
  await session.login('a@example.com', 'pw')
  const get = (path, signal) => session.request(path, { method: 'GET', signal }) // = apiClient.get
  const controller = new AbortController()

  const view = await fetchBoardView(get, CID, BID, { createdAfter: '2026-12-01T00:00:00.000+05:00' }, controller.signal)
  assert.equal(view.board.id, BID)
  const call = seen.at(-1)
  assert.equal(call.url, `${BASE}/api/v1/companies/${CID}/boards/${BID}/view/?created_after=2026-12-01T00%3A00%3A00.000%2B05%3A00`)
  assert.equal(call.auth, 'Bearer A1')
  assert.equal(call.signal, controller.signal)
  assert.equal(call.method, 'GET')

  await assert.rejects(fetchColumnPage(get, CID, BID, SID, {}, 'tampered'), (e) => e instanceof ApiError && e.status === 400 && e.code === 'invalid_cursor')
})

test('chooseBoard: the requested board of this kind, else the first by position (not list order)', () => {
  // The backend lists boards by kind, then position: operations before sales.
  const boards = [
    { id: 'o1', kind: 'operations', position: 4, name: 'Under Contract' },
    { id: 's2', kind: 'sales', position: 1, name: 'On Market' },
    { id: 's1', kind: 'sales', position: 0, name: 'Active Leads' },
  ]
  assert.equal(chooseBoard(boards, 'sales').id, 's1')
  assert.equal(chooseBoard(boards, 'sales', 's2').id, 's2')
  assert.equal(chooseBoard(boards, 'sales', 'o1').id, 's1', 'a board of the other kind is not opened')
  assert.equal(chooseBoard(boards, 'sales', 'gone').id, 's1')
  assert.equal(chooseBoard(boards, 'operations').id, 'o1')
  assert.equal(chooseBoard([], 'sales'), null)
})

// --- card adapter ----------------------------------------------------------------------------

const apiCard = (over = {}) => ({
  id: '44444444-4444-4444-8444-444444444444', number: 1042, name: 'Jane Doe', phone: '(555) 010-2000', address: '12 Oak St, Austin, TX 78701',
  board: { id: 'b-ops', key: 'under_contract', name: 'Under Contract' },
  stage: { id: 's-esc', key: 'in_escrow', name: 'In Escrow' },
  stage_entered_at: '2026-12-20T10:00:00+05:00', temperature: 'hot',
  channel: { id: C1, name: 'Direct mail' }, vendor: { id: V1, name: 'Acme Mailers' }, source: { id: 'src1', name: 'Manual' },
  seats: [{ role: 'sales_rep', membership_id: 'm-1', assigned_at: '2026-12-21T09:00:00Z' }],
  tags: [{ id: T1, name: 'Motivated', color: '#22c55e' }],
  asking_price: '185000.10', archived_at: null,
  created_at: '2026-12-01T08:00:00.123456+05:00', updated_at: '2026-12-24T08:00:00Z', version: 7,
  ...over,
})

test('the adapter maps every D2.0 card field accurately', () => {
  const m = adaptBoardCard(apiCard())
  assert.equal(m.id, '44444444-4444-4444-8444-444444444444')
  assert.equal(m.version, 7, 'kept for D2.2 moves')
  assert.equal(m.number, 1042)
  assert.equal(m.name, 'Jane Doe')
  assert.equal(m.phone, '(555) 010-2000')
  assert.equal(m.address, '12 Oak St, Austin, TX 78701')
  assert.equal(m.temperature, 'hot')
  assert.deepEqual(m.board, { id: 'b-ops', key: 'under_contract', name: 'Under Contract' })
  assert.deepEqual(m.stage, { id: 's-esc', key: 'in_escrow', name: 'In Escrow' }, 'the hand-off card shows its Operations stage')
  assert.deepEqual(m.tags, [{ id: T1, name: 'Motivated', color: '#22c55e' }])
  assert.deepEqual(m.source, { id: 'src1', name: 'Manual' })
  assert.deepEqual(m.vendor, { id: V1, name: 'Acme Mailers' })
  assert.deepEqual(m.channel, { id: C1, name: 'Direct mail' })
  assert.deepEqual(m.seats, [{ role: 'sales_rep', membershipId: 'm-1', assignedAt: Date.parse('2026-12-21T09:00:00Z') }])
  assert.equal(m.createdAt, Date.parse('2026-12-01T08:00:00.123+05:00'))
  assert.equal(m.stageEnteredAt, Date.parse('2026-12-20T05:00:00Z'))
  assert.equal(m.updatedAt, Date.parse('2026-12-24T08:00:00Z'))
})

test('empty temperature (and anything unknown) is the no-temperature value, null', () => {
  assert.equal(adaptBoardCard(apiCard({ temperature: '' })).temperature, null)
  assert.equal(adaptTemperature(''), null)
  assert.equal(adaptTemperature('boiling'), null)
  assert.equal(adaptTemperature('constructor'), null, 'no prototype keys')
  assert.equal(adaptTemperature(undefined), null)
  for (const t of ['hot', 'warm', 'cold']) assert.equal(adaptTemperature(t), t)
})

test('the asking price stays the exact decimal string the API sent', () => {
  for (const price of ['185000.10', '0.10', '99999999999999.99', '0.00']) {
    assert.equal(adaptBoardCard(apiCard({ asking_price: price })).askingPrice, price)
  }
  assert.equal(adaptBoardCard(apiCard({ asking_price: null })).askingPrice, null)
  assert.equal(typeof adaptBoardCard(apiCard()).askingPrice, 'string')
})

test('missing values stay missing: no address is null, no contact is empty, null refs stay null', () => {
  const m = adaptBoardCard(apiCard({ address: '', name: '', phone: '', channel: null, vendor: null, source: null, seats: [], tags: [] }))
  assert.equal(m.address, null)
  assert.equal(m.name, '')
  assert.equal(m.phone, '')
  assert.equal(m.channel, null)
  assert.equal(m.vendor, null)
  assert.equal(m.source, null)
  assert.deepEqual(m.seats, [])
  assert.deepEqual(m.tags, [])
})

test('unsupported information is not fabricated', () => {
  const m = adaptBoardCard(apiCard())
  const keys = Object.keys(m).sort()
  assert.deepEqual(keys, ['address', 'askingPrice', 'board', 'channel', 'createdAt', 'id', 'name', 'number', 'phone', 'seats', 'source', 'stage', 'stageEnteredAt', 'tags', 'temperature', 'updatedAt', 'vendor', 'version'])
  for (const absent of ['tasks', 'calls', 'texts', 'lastContactAt', 'open', 'afterHours', 'botOn', 'dealType', 'listingTags', 'money', 'ownerIds', 'reason', 'dates', 'contacts', 'properties']) {
    assert.ok(!(absent in m), `${absent} must not exist`)
  }
  assert.ok(m.seats.every((s) => Object.keys(s).sort().join() === 'assignedAt,membershipId,role'), 'no member names invented')
})

test('the adapter copies: the API payload is not shared or mutated', () => {
  const card = apiCard()
  const m = adaptBoardCard(card)
  m.tags[0].name = 'changed'
  m.board.name = 'changed'
  assert.equal(card.tags[0].name, 'Motivated')
  assert.equal(card.board.name, 'Under Contract')
})

test('an invalid timestamp fails loudly instead of becoming a wrong date', () => {
  assert.throws(() => adaptBoardCard(apiCard({ created_at: 'garbage' })), /created_at/)
})

test('adaptBoardCards keeps the server order', () => {
  const cards = [apiCard({ id: 'x', number: 3 }), apiCard({ id: 'y', number: 2 })]
  assert.deepEqual(adaptBoardCards(cards).map((c) => c.id), ['x', 'y'])
})

test('API mode card fields: only what D2.0 fills, no seat avatars', () => {
  assert.deepEqual([...API_CARD_FIELDS], ['sellerName', 'phone', 'temperature', 'moneyLine', 'created', 'cameFrom', 'vendor', 'timeInColumn', 'tags'])
  const defaults = ['sellerName', 'phone', 'open', 'afterHours', 'temperature', 'listingTags', 'moneyLine', 'scheduledClose', 'nextTask', 'activity', 'botCampaign', 'people', 'created', 'cameFrom', 'timeInColumn', 'tags', 'dealTypeLabel', 'vendor']
  assert.deepEqual(supportedCardFields(defaults), ['sellerName', 'phone', 'temperature', 'moneyLine', 'created', 'cameFrom', 'timeInColumn', 'tags', 'vendor'], "the user's order is kept")
  for (const f of ['people', 'open', 'nextTask', 'activity', 'dealTypeLabel', 'listingTags', 'scheduledClose', 'botCampaign', 'afterHours', 'dealReason']) {
    assert.ok(!supportedCardFields([f]).length, `${f} is unsupported`)
  }
})
