// D2.1b board page logic: demo/API mode, board resolution, query-key isolation, the retry rule,
// failure classification, the board model (server order and counts, hand-off last) and money text.
// Run: npm run test:board
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  HANDOFF_COLOR, boardKeys, boardNoun, boardPageMode, boardsOfKind, buildBoardModel, classifyBoardFailure, demoBoardOf, formatDecimalUsd,
  gateHintOf, selectBoard, shouldRetryBoardRead,
} from '../src/lib/board-view.ts'
import { ApiError } from '../src/services/api/errors.ts'

const board = (id, kind, position, name = id) => ({ id, kind, position, name, key: id, built_in: true, is_active: true, stages: [] })
// The backend's own order: kind, then position (so operations before sales).
const BOARDS = [board('ops-uc', 'operations', 4, 'Under Contract'), board('ops-closed', 'operations', 6, 'Closed'), board('sales-market', 'sales', 1, 'On Market'), board('sales-active', 'sales', 0, 'Active Leads')]

const card = (id, over = {}) => ({
  id, number: 1, name: 'Jane', phone: '', address: '1 Main St', board: { id: 'b', key: 'k', name: 'B' }, stage: { id: 's', key: 'k', name: 'S' },
  stage_entered_at: '2026-12-01T00:00:00Z', temperature: '', channel: null, vendor: null, source: null, seats: [], tags: [],
  asking_price: null, archived_at: null, created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z', version: 1, ...over,
})

const VIEW = {
  board: { id: 'sales-active', key: 'active_leads', name: 'Active Leads', kind: 'sales', position: 0 },
  page_size: 50,
  sort: { active: 'newest', options: [{ key: 'newest', label: 'Newest first' }] },
  header_total: 175,
  tabs: [
    { id: 'sales-active', key: 'active_leads', name: 'Active Leads', kind: 'sales', position: 0, count: 165 },
    { id: 'sales-market', key: 'on_market', name: 'On Market', kind: 'sales', position: 1, count: 3 },
  ],
  columns: [
    { id: 'st-new', key: 'new_leads', name: 'New Leads', color: '#ec4899', position: 0, count: 120, cards: [card('a'), card('b')], next_cursor: 'cur' },
    { id: 'st-disc', key: 'discovery', name: 'Discovery', color: '#f59e0b', position: 1, count: 0, cards: [], next_cursor: null },
    { id: 'st-pre', key: 'under_contract_pre_operation', name: 'Under Contract, Pre Operation', color: '#64748b', position: 6, count: 45, cards: [card('c')], next_cursor: null },
  ],
  handoff: {
    id: 'handoff', name: 'Under Contract', source_board: { id: 'ops-uc', key: 'under_contract', name: 'Under Contract', kind: 'operations', position: 4 },
    count: 10, cards: [card('h1', { stage: { id: 'esc', key: 'in_escrow', name: 'In Escrow' } })], next_cursor: 'hcur',
  },
  financials: { supported: false },
}

// --- mode ---------------------------------------------------------------------------------------

test('API mode only when a backend is configured; the demo otherwise', () => {
  assert.equal(boardPageMode(true), 'api')
  assert.equal(boardPageMode(false), 'demo')
  assert.equal(demoBoardOf('sales'), 'acq')
  assert.equal(demoBoardOf('operations'), 'dispo')
})

// --- board resolution ---------------------------------------------------------------------------

test('Sales and Operations each open their first board by position, not the list order', () => {
  assert.deepEqual(selectBoard(BOARDS, 'sales', null), { kind: 'board', board: BOARDS[3] })
  assert.deepEqual(selectBoard(BOARDS, 'operations', undefined), { kind: 'board', board: BOARDS[0] })
  assert.deepEqual(boardsOfKind(BOARDS, 'sales').map((b) => b.id), ['sales-active', 'sales-market'])
})

test('an explicit board UUID of the right kind opens that board', () => {
  assert.deepEqual(selectBoard(BOARDS, 'sales', 'sales-market'), { kind: 'board', board: BOARDS[2] })
  assert.deepEqual(selectBoard(BOARDS, 'operations', 'ops-closed'), { kind: 'board', board: BOARDS[1] })
})

test('a board of the other kind, or an unknown board, is reported, never silently replaced', () => {
  assert.deepEqual(selectBoard(BOARDS, 'sales', 'ops-uc'), { kind: 'unavailable', requestedId: 'ops-uc', fallback: BOARDS[3] })
  assert.deepEqual(selectBoard(BOARDS, 'operations', 'sales-active'), { kind: 'unavailable', requestedId: 'sales-active', fallback: BOARDS[0] })
  assert.deepEqual(selectBoard(BOARDS, 'sales', 'no-such-board'), { kind: 'unavailable', requestedId: 'no-such-board', fallback: BOARDS[3] })
})

test('no visible board of the kind means no access (the list holds only permitted kinds)', () => {
  const salesOnly = BOARDS.filter((b) => b.kind === 'sales')
  assert.deepEqual(selectBoard(salesOnly, 'operations', null), { kind: 'noAccess' })
  assert.deepEqual(selectBoard(salesOnly, 'operations', 'ops-uc'), { kind: 'noAccess' })
  assert.deepEqual(selectBoard([], 'sales', null), { kind: 'noAccess' })
})

// --- query keys ---------------------------------------------------------------------------------

test('query keys isolate companies, boards and filters', () => {
  assert.deepEqual(boardKeys.list('c1'), ['board', 'c1', 'list'])
  assert.deepEqual(boardKeys.view('c1', 'b1'), ['board', 'c1', 'view', 'b1', ''])
  assert.notDeepEqual(boardKeys.view('c1', 'b1'), boardKeys.view('c2', 'b1'), 'another workspace never shares a cache entry')
  assert.notDeepEqual(boardKeys.view('c1', 'b1'), boardKeys.view('c1', 'b2'), 'another board never shares a cache entry')
  assert.notDeepEqual(boardKeys.list('c1'), boardKeys.list('c2'))
  assert.notDeepEqual(boardKeys.view('c1', 'b1', { temperatures: ['hot'] }), boardKeys.view('c1', 'b1'))
  assert.deepEqual(boardKeys.view('c1', 'b1', { q: ' x ' }), boardKeys.view('c1', 'b1', { q: 'x' }), 'equal filters share (dedupe)')
  for (const key of [boardKeys.list('c9'), boardKeys.view('c9', 'b')]) assert.deepEqual(key.slice(0, 2), boardKeys.all('c9'))
})

// --- retry and failures -------------------------------------------------------------------------

test('only network failures and 5xx are retried, once', () => {
  assert.equal(shouldRetryBoardRead(0, new ApiError('down', 0)), true)
  assert.equal(shouldRetryBoardRead(0, new ApiError('boom', 503)), true)
  assert.equal(shouldRetryBoardRead(1, new ApiError('boom', 503)), false)
  for (const status of [400, 401, 403, 404, 409, 429]) assert.equal(shouldRetryBoardRead(0, new ApiError('x', status)), false, String(status))
  assert.equal(shouldRetryBoardRead(0, new ApiError('cancelled', 0, { code: 'aborted' })), false)
  assert.equal(shouldRetryBoardRead(0, new Error('a programming error')), false)
})

test('failures: 404 board_not_found is unavailable, 403 is no access, the rest show the server message', () => {
  assert.deepEqual(classifyBoardFailure(new ApiError('No such board.', 404, { code: 'board_not_found' })), { kind: 'unavailable' })
  assert.deepEqual(classifyBoardFailure(new ApiError('You do not have permission: leads.view', 403, { code: 'permission_denied' })), { kind: 'noAccess' }, 'no permission detail leaks')
  assert.deepEqual(classifyBoardFailure(new ApiError('Server error.', 500)), { kind: 'error', message: 'Server error.' })
  assert.deepEqual(classifyBoardFailure(new ApiError("Can't reach the server. Check your connection and try again.", 0)), { kind: 'error', message: "Can't reach the server. Check your connection and try again." })
  assert.deepEqual(classifyBoardFailure(new Error('')), { kind: 'error', message: "The board couldn't be loaded. Try again." })
  assert.deepEqual(classifyBoardFailure(null), { kind: 'error', message: "The board couldn't be loaded. Try again." })
})

// --- the board model ----------------------------------------------------------------------------

test('columns keep the server order and the server counts; the hand-off comes last', () => {
  const m = buildBoardModel(VIEW)
  assert.deepEqual(m.columns.map((c) => [c.id, c.kind, c.name, c.count]), [
    ['st-new', 'stage', 'New Leads', 120],
    ['st-disc', 'stage', 'Discovery', 0],
    ['st-pre', 'stage', 'Under Contract, Pre Operation', 45],
    ['handoff', 'handoff', 'Under Contract', 10],
  ])
  assert.equal(m.columns[0].cards.length, 2, 'the counts are not the loaded cards')
  assert.equal(m.columns[0].notLoaded, 118)
  assert.equal(m.columns[1].notLoaded, 0)
  assert.equal(m.columns[0].nextCursor, 'cur', 'kept for Load more (D2.1c)')
})

test('the hand-off keeps its own cards, count and title (the source board name), with each card\'s Operations stage', () => {
  const m = buildBoardModel(VIEW)
  const h = m.columns.at(-1)
  assert.equal(h.name, 'Under Contract')
  assert.equal(h.color, HANDOFF_COLOR)
  assert.deepEqual(h.cards.map((c) => [c.id, c.stage.name]), [['h1', 'In Escrow']])
  assert.equal(h.notLoaded, 9)
  assert.equal(h.nextCursor, 'hcur')
  assert.ok(!m.columns.slice(0, -1).some((c) => c.cards.some((x) => x.id === 'h1')), 'never merged into a regular stage')
  assert.equal(m.hasHandoff, true)
})

test('no hand-off column when the server sends none', () => {
  const m = buildBoardModel({ ...VIEW, handoff: null })
  assert.equal(m.hasHandoff, false)
  assert.ok(m.columns.every((c) => c.kind === 'stage'))
  assert.equal(m.columns.length, 3)
})

test('header total, tabs and sort come from the server, unchanged', () => {
  const m = buildBoardModel(VIEW)
  assert.equal(m.headerTotal, 175)
  assert.deepEqual(m.tabs, [
    { id: 'sales-active', name: 'Active Leads', count: 165, active: true },
    { id: 'sales-market', name: 'On Market', count: 3, active: false },
  ])
  assert.equal(m.sortLabel, 'Newest first')
  assert.equal(m.boardId, 'sales-active')
  assert.equal(m.financialsSupported, false)
})

test('an empty board is flagged by the server counts', () => {
  const empty = { ...VIEW, header_total: 0, columns: VIEW.columns.map((c) => ({ ...c, count: 0, cards: [] })), handoff: { ...VIEW.handoff, count: 0, cards: [] } }
  assert.equal(buildBoardModel(empty).isEmpty, true)
  assert.equal(buildBoardModel(VIEW).isEmpty, false)
})

test('a malformed card fails the model (an error state), rather than drawing wrong data', () => {
  const bad = { ...VIEW, columns: [{ ...VIEW.columns[0], cards: [card('x', { created_at: 'nope' })] }] }
  assert.throws(() => buildBoardModel(bad), /created_at/)
})

// --- display ------------------------------------------------------------------------------------

test('asking price text comes from the decimal string itself', () => {
  assert.equal(formatDecimalUsd('185000.00'), '$185,000')
  assert.equal(formatDecimalUsd('185000.10'), '$185,000.10')
  assert.equal(formatDecimalUsd('99999999999999.99'), '$99,999,999,999,999.99', 'no float rounding')
  assert.equal(formatDecimalUsd('0.00'), '$0')
  assert.equal(formatDecimalUsd('0.5'), '$0.50')
  assert.equal(formatDecimalUsd('1000'), '$1,000')
  assert.equal(formatDecimalUsd(null), null)
  assert.equal(formatDecimalUsd('12,000'), null)
  assert.equal(formatDecimalUsd('abc'), null)
})

test('nouns follow the board kind', () => {
  assert.equal(boardNoun('sales', 2), 'leads')
  assert.equal(boardNoun('sales', 1), 'lead')
  assert.equal(boardNoun('operations', 0), 'deals')
  assert.equal(boardNoun('operations', 1), 'deal')
})

// --- D2.2b: keys kept for stage moves -----------------------------------------------------------

test('the model keeps the server\'s board key and kind and each stage column\'s key; the hand-off has none', () => {
  const m = buildBoardModel(VIEW)
  assert.equal(m.boardKey, 'active_leads')
  assert.equal(m.boardKind, 'sales')
  assert.deepEqual(m.columns.map((c) => [c.id, c.key]), [['st-new', 'new_leads'], ['st-disc', 'discovery'], ['st-pre', 'under_contract_pre_operation'], ['handoff', null]])
  assert.deepEqual(boardKeys.views('c1'), ['board', 'c1', 'view'])
  assert.deepEqual(boardKeys.view('c1', 'b1').slice(0, 3), boardKeys.views('c1'), 'every board view sits under the views prefix')
})

// --- D2.2c gate hints ---------------------------------------------------------------------------

test('gateHintOf keeps only a well-formed {key, supported} hint', () => {
  assert.deepEqual(gateHintOf({ key: 'cancelled', supported: true }), { key: 'cancelled', supported: true })
  assert.deepEqual(gateHintOf({ key: 'cold', supported: false, extra: 1 }), { key: 'cold', supported: false })
  for (const v of [null, undefined, 'cancelled', {}, { key: '' , supported: true }, { key: 'x' }, { key: 'x', supported: 'yes' }, { key: 3, supported: true }]) {
    assert.equal(gateHintOf(v), null, JSON.stringify(v))
  }
})

test('each stage column carries its move gate hint; none on plain stages, on an older backend, or on the hand-off', () => {
  const view = { ...VIEW, columns: VIEW.columns.map((c, i) => (i === 1 ? { ...c, move_gate: { key: 'cancelled', supported: true }, entry_gate: null } : c)), handoff: { ...VIEW.handoff, entry_gate: { key: 'cancelled', supported: true } } }
  const m = buildBoardModel(view)
  assert.deepEqual(m.columns.map((c) => c.moveGate), [null, { key: 'cancelled', supported: true }, null, null])
  assert.deepEqual(buildBoardModel(VIEW).columns.map((c) => c.moveGate), [null, null, null, null], 'a backend without hints')
})

test('the move-form definitions have their own key under the company', () => {
  assert.deepEqual(boardKeys.moveForms('c1'), ['board', 'c1', 'move-forms'])
  assert.notDeepEqual(boardKeys.moveForms('c1'), boardKeys.moveForms('c2'))
})
