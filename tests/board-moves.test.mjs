// D2.2b stage moves: the lead API service (move / fetch), gate parsing, and the pure move logic:
// drop targets, the optimistic overlay (start, confirm, rollback, settle), counts, the loaded-range
// rule, duplicate prevention, error classification, reconciliation and runMove's one-POST rule.
// Run: npm run test:board   (Node 24 loads the real TypeScript modules by stripping their types)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fetchLead, leadMovePath, leadPath, moveLead } from '../src/services/api/leads.ts'
import { ApiError, errorFromResponse } from '../src/services/api/errors.ts'
import { createSession } from '../src/services/api/session.ts'
import { createMoveReconciler, FOLLOW_UP_DELAYS_MS } from '../src/lib/board-move-reconciler.ts'
import {
  applyMoveOverlay, classifyMoveError, confirmMove, dropDecision, emptyOverlay, fitsLoadedRange, isDraggableFrom, isDropTarget, isMoveLocked,
  markUnresolved, moveOutcomeMessage, newestFirst, RECHECK_DELAY_MS, recheckUnresolved, reconcileMove, requirementLabel, rollbackMove, runMove, settleOverlay, startMove,
  UNRESOLVED_MESSAGE, keepsDialogOpen,
} from '../src/lib/board-moves.ts'

const CID = '11111111-1111-4111-8111-111111111111'
const BID = '22222222-2222-4222-8222-222222222222'
const LID = '44444444-4444-4444-8444-444444444444'
const S_NEW = '33333333-3333-4333-8333-000000000001'
const S_DISC = '33333333-3333-4333-8333-000000000002'

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

/** A lead detail exactly as LeadDetailSerializer shapes it. */
const detail = (over = {}) => ({
  id: LID, number: 1042, board: { id: BID, key: 'active_leads', name: 'Active Leads' }, stage: { id: S_DISC, key: 'discovery', name: 'Discovery' },
  stage_entered_at: '2026-12-30T10:00:00Z', temperature: '', channel: null, vendor: null, source: null,
  asking_price: null, last_offer: null, arv: null, cash_mao: null, rehab_estimate: null, novation_mao: null, list_price: null,
  contacts: [], properties: [], seats: [], tags: [], created_by_id: null, version: 4, archived_at: null,
  created_at: '2026-12-01T10:00:00Z', updated_at: '2026-12-30T10:00:00Z', ...over,
})

/** A recording stand-in for apiClient.post / apiClient.get. */
function fakeApi({ post = async () => detail(), get = async () => detail() } = {}) {
  const posts = []
  const gets = []
  return {
    posts, gets,
    post: async (path, body) => { posts.push({ path, body }); return post(path, body) },
    get: async (path, signal) => { gets.push({ path, signal }); return get(path, signal) },
  }
}

// --- API foundation ------------------------------------------------------------------------------

test('move and detail paths follow the backend routes, company-scoped, relative to /api/v1, encoded', () => {
  assert.equal(leadPath(CID, LID), `/companies/${CID}/leads/${LID}/`)
  assert.equal(leadMovePath(CID, LID), `/companies/${CID}/leads/${LID}/move/`)
  assert.equal(leadMovePath('a/b', 'c?d'), '/companies/a%2Fb/leads/c%3Fd/move/', 'an id can never change the route')
})

test('moveLead posts exactly {expected_version, board, stage} and resolves with the lead detail', async () => {
  const api = fakeApi()
  const lead = await moveLead(api.post, CID, LID, { expected_version: 3, board: BID, stage: S_DISC })
  assert.deepEqual(api.posts, [{ path: `/companies/${CID}/leads/${LID}/move/`, body: { expected_version: 3, board: BID, stage: S_DISC } }])
  assert.deepEqual(Object.keys(api.posts[0].body), ['expected_version', 'board', 'stage'], 'no reason, nothing else')
  assert.equal(lead.version, 4)
  assert.equal(lead.stage.id, S_DISC)
})

test('moveLead sends a reason only when one is given, and never extra fields', async () => {
  const api = fakeApi()
  await moveLead(api.post, CID, LID, { expected_version: 1, board: BID, stage: S_DISC, reason: 'Called back', extra: 'x' })
  assert.deepEqual(api.posts[0].body, { expected_version: 1, board: BID, stage: S_DISC, reason: 'Called back' })
})

test('fetchLead uses the given GET with the detail path and passes the AbortSignal', async () => {
  const api = fakeApi()
  const controller = new AbortController()
  await fetchLead(api.get, CID, LID, controller.signal)
  assert.deepEqual(api.gets, [{ path: `/companies/${CID}/leads/${LID}/`, signal: controller.signal }])
})

test('a 409 gate refusal keeps its gate; other errors have none (compatible with existing parsing)', async () => {
  const gated = await errorFromResponse(json(409, {
    detail: 'This move needs a form that is not available yet, so the lead was not moved.', code: 'move_form_unavailable',
    gate: { key: 'offers_made', requires: ['deal_type', 'offer_amount'] },
  }))
  assert.deepEqual([gated.status, gated.code, gated.gate], [409, 'move_form_unavailable', { key: 'offers_made', requires: ['deal_type', 'offer_amount'] }])
  const hold = await errorFromResponse(json(409, { detail: 'Moves into Under Contract, Pre Operation are refused while Pre-Operation hold is off.', code: 'pre_operation_hold_off', gate: { key: 'pre_operation_hold', requires: [] } }))
  assert.deepEqual(hold.gate, { key: 'pre_operation_hold', requires: [] })
  const conflict = await errorFromResponse(json(409, { detail: 'Changed.', code: 'version_conflict', current_version: 7 }))
  assert.deepEqual([conflict.gate, conflict.currentVersion], [undefined, 7])
  const forbidden = await errorFromResponse(json(403, { detail: 'You do not have permission to perform this action.' }))
  assert.deepEqual([forbidden.status, forbidden.code, forbidden.gate], [403, 'error', undefined], 'the generic 403 has no code')
  for (const bad of [null, 'x', { key: 1, requires: [] }, { key: 'k', requires: 'a' }, { key: 'k', requires: [1] }, { requires: [] }]) {
    assert.equal((await errorFromResponse(json(409, { detail: 'd', code: 'move_form_unavailable', gate: bad }))).gate, undefined, JSON.stringify(bad))
  }
  assert.equal(new ApiError('x', 400).gate, undefined)
})

test('through the real session: the move POST carries the Bearer token; a 401 is refreshed and the POST resent once', async () => {
  const BASE = 'http://api.test'
  const seen = []
  let moves = 0
  const fetch = async (url, init) => {
    seen.push({ url, method: init.method, auth: init.headers.Authorization ?? null, body: init.body })
    if (url === `${BASE}/api/v1/auth/login/`) return json(200, { access: 'A1', refresh: 'R1' })
    if (url === `${BASE}/api/v1/auth/refresh/`) return json(200, { access: 'A2', refresh: 'R2' })
    if (url.endsWith('/move/')) {
      moves += 1
      if (init.headers.Authorization === 'Bearer A1') return json(401, { detail: 'Token expired.', code: 'token_not_valid' })
      return json(200, detail())
    }
    return json(404, { detail: 'Not found.' })
  }
  const session = createSession({ baseUrl: BASE, fetch, storage: null, channel: () => null })
  await session.login('a@example.com', 'pw')
  const post = (path, body) => session.request(path, { method: 'POST', body }) // = apiClient.post
  const lead = await moveLead(post, CID, LID, { expected_version: 3, board: BID, stage: S_DISC })
  assert.equal(lead.version, 4)
  const movePosts = seen.filter((c) => c.url.endsWith('/move/'))
  assert.deepEqual(movePosts.map((c) => [c.method, c.auth]), [['POST', 'Bearer A1'], ['POST', 'Bearer A2']], 'rejected before processing, then the one retry')
  assert.equal(moves, 2)
  assert.deepEqual(JSON.parse(movePosts[1].body), { expected_version: 3, board: BID, stage: S_DISC })
  assert.equal(movePosts[0].url, `${BASE}/api/v1/companies/${CID}/leads/${LID}/move/`)
})

// --- drop targets --------------------------------------------------------------------------------

const stageCol = (id) => ({ id, kind: 'stage' })
const handoffCol = { id: 'handoff', kind: 'handoff' }

test('only regular stage columns are destinations; the hand-off never is, nor a source', () => {
  assert.equal(isDropTarget(stageCol('a')), true)
  assert.equal(isDropTarget(handoffCol), false)
  assert.equal(isDraggableFrom(stageCol('a')), true)
  assert.equal(isDraggableFrom(handoffCol), false, 'hand-off cards are not draggable')
  assert.deepEqual(dropDecision(stageCol('a'), stageCol('b')), { ok: true, stageId: 'b' })
  assert.deepEqual(dropDecision(stageCol('a'), handoffCol), { ok: false, reason: 'handoff' })
  assert.deepEqual(dropDecision(handoffCol, stageCol('a')), { ok: false, reason: 'fromHandoff' })
  assert.deepEqual(dropDecision(stageCol('a'), stageCol('a')), { ok: false, reason: 'sameColumn' }, 'no reordering')
  assert.deepEqual(dropDecision(stageCol('a'), null), { ok: false, reason: 'noTarget' })
  assert.deepEqual(dropDecision(undefined, stageCol('a')), { ok: false, reason: 'noTarget' })
})

test('gated destinations are not predicted: a gated stage is an ordinary drop target (the server decides)', () => {
  for (const id of ['due_dilligence', 'offer_ready', 'offers_made', 'under_contract_pre_operation', 'cancelled']) {
    assert.deepEqual(dropDecision(stageCol('new_leads'), stageCol(id)), { ok: true, stageId: id })
  }
})

// --- the overlay ---------------------------------------------------------------------------------

/** A card model with what the overlay reads. Newer `created` sorts first. */
const card = (id, created, number = created, over = {}) => ({ id, number, createdAt: created, version: 3, stage: { id: 'src', key: 'k', name: 'Src' }, ...over })
const col = (id, cards, { count = cards.length, hasMore = false, kind = 'stage', key = `${id}-key`, name = `${id} name` } = {}) => ({ id, kind, key, name, count, cards, hasMore })
const start = (overlay, c, from = 'A', to = 'B', generation = 'g1', boardId = 'board1') =>
  startMove(overlay, { leadId: c.id, boardId, generation, fromColumnId: from, toColumnId: to, card: c })
const ids = (cards) => cards.map((c) => c.id)

test('starting a move records it as pending with the card version; a second start for the lead is refused', () => {
  const c = card('L1', 100)
  const o = start(emptyOverlay, c)
  assert.deepEqual(o.moves.L1, {
    leadId: 'L1', boardId: 'board1', generation: 'g1', fromColumnId: 'A', toColumnId: 'B', card: c,
    expectedVersion: 3, status: 'pending', version: null, confirmedAt: null, unresolvedAt: null,
  })
  assert.equal(isMoveLocked(o, 'L1'), true)
  assert.equal(start(o, c, 'A', 'C'), null, 'duplicate: nothing may be sent')
  assert.equal(isMoveLocked(emptyOverlay, 'L1'), false)
  assert.deepEqual(emptyOverlay.moves, {}, 'the shared empty overlay is never mutated')
  const both = start(o, card('L2', 90))
  assert.deepEqual(Object.keys(both.moves), ['L1', 'L2'], 'different leads move concurrently')
})

test('confirm keeps the move (still locked) with the new version; rollback drops it', () => {
  const o = start(emptyOverlay, card('L1', 100))
  const confirmed = confirmMove(o, 'L1', 4, 1000)
  assert.deepEqual([confirmed.moves.L1.status, confirmed.moves.L1.version, confirmed.moves.L1.confirmedAt], ['confirmed', 4, 1000])
  assert.equal(isMoveLocked(confirmed, 'L1'), true, 'locked until a fresh overview settles it')
  assert.equal(confirmMove(o, 'nope', 4, 1), o, 'unknown lead: unchanged')
  const rolled = rollbackMove(confirmed, 'L1')
  assert.deepEqual(rolled.moves, {})
  assert.equal(rollbackMove(rolled, 'L1'), rolled, 'nothing to roll back: same object')
  assert.equal(o.moves.L1.status, 'pending', 'immutable updates')
})

test('a fresh overview settles confirmed moves of its board fetched after the confirmation; pending ones stay', () => {
  let o = start(emptyOverlay, card('L1', 100))
  o = start(o, card('L2', 90))
  o = start(o, card('L3', 80), 'A', 'B', 'g1', 'board2')
  o = confirmMove(o, 'L1', 4, 1000)
  o = confirmMove(o, 'L3', 9, 1000)
  assert.equal(settleOverlay(o, 'board1', 999), o, 'an overview fetched before the confirmation settles nothing')
  const s = settleOverlay(o, 'board1', 1000)
  assert.deepEqual(Object.keys(s.moves), ['L2', 'L3'], 'L1 settled; L2 still pending; L3 belongs to another board')
  assert.equal(isMoveLocked(s, 'L1'), false, 'the lead can be moved again')
  assert.deepEqual(Object.keys(settleOverlay(s, 'board2', 2000).moves), ['L2'])
})

test('the overlay hides the card from its source, shows it in the target, and moves the counts by one', () => {
  const L1 = card('L1', 100)
  const columns = [col('A', [card('a1', 300), L1, card('a2', 50)], { count: 10, hasMore: true }), col('B', [card('b1', 200), card('b2', 20)], { count: 2 })]
  const o = start(emptyOverlay, L1)
  const r = applyMoveOverlay(columns, o, { boardId: 'board1', generation: 'g1' })
  assert.deepEqual(ids(r.columns.A.cards), ['a1', 'a2'])
  assert.deepEqual(ids(r.columns.B.cards), ['b1', 'L1', 'b2'], 'in the server order (Newest first)')
  assert.deepEqual([r.columns.A.count, r.columns.B.count], [9, 3])
  assert.deepEqual([...r.pending], ['L1'])
  const moved = r.columns.B.cards[1]
  assert.deepEqual(moved.stage, { id: 'B', key: 'B-key', name: 'B name' }, 'the card shows its new stage')
  assert.deepEqual(L1.stage, { id: 'src', key: 'k', name: 'Src' }, 'the input card is not mutated')
  assert.deepEqual(ids(columns[0].cards), ['a1', 'L1', 'a2'], 'the server data is not mutated')
})

test('without moves (or with moves of another board) the columns are the server\'s', () => {
  const columns = [col('A', [card('a1', 3)], { count: 5 }), col('B', [], { count: 0 })]
  const none = applyMoveOverlay(columns, emptyOverlay, { boardId: 'board1', generation: 'g1' })
  assert.deepEqual([ids(none.columns.A.cards), none.columns.A.count, none.columns.B.count, none.pending.size], [['a1'], 5, 0, 0])
  const other = applyMoveOverlay(columns, start(emptyOverlay, columns[0].cards[0], 'A', 'B', 'g1', 'board2'), { boardId: 'board1', generation: 'g1' })
  assert.deepEqual([ids(other.columns.A.cards), ids(other.columns.B.cards), other.columns.A.count, other.pending.size], [['a1'], [], 5, 0], 'never shown on another board')
})

test('loaded range: a card past the last loaded card of a column with more pages is counted, not shown', () => {
  const old = card('L1', 10)
  const target = col('B', [card('b1', 300), card('b2', 200)], { count: 80, hasMore: true })
  assert.equal(fitsLoadedRange(target.cards, true, old), false)
  assert.equal(fitsLoadedRange(target.cards, true, card('x', 250)), true)
  assert.equal(fitsLoadedRange(target.cards, false, old), true, 'a fully loaded column takes any card')
  assert.equal(fitsLoadedRange([], true, old), false, 'nothing loaded but more on the server: not shown')
  assert.equal(fitsLoadedRange([], false, old), true)
  const r = applyMoveOverlay([col('A', [old]), target], start(emptyOverlay, old), { boardId: 'board1', generation: 'g1' })
  assert.deepEqual([ids(r.columns.B.cards), r.columns.B.count, ids(r.columns.A.cards), r.columns.A.count], [['b1', 'b2'], 81, [], 0])
})

test('Newest first: created_at descending, then the lead number descending (the server order)', () => {
  const sorted = [card('a', 100, 1), card('b', 200, 2), card('c', 100, 5)].sort(newestFirst)
  assert.deepEqual(ids(sorted), ['b', 'c', 'a'])
})

test('no duplicates: the moving card is hidden everywhere the data shows it, and shown once', () => {
  const L1 = card('L1', 100)
  // A fresher overview already lists L1 in the target, and an old page still lists it in the source.
  const columns = [col('A', [L1], { count: 1 }), col('B', [card('b1', 200), L1], { count: 2 })]
  const o = confirmMove(start(emptyOverlay, L1), 'L1', 4, 1000)
  const r = applyMoveOverlay(columns, o, { boardId: 'board1', generation: 'g2' })
  assert.deepEqual(ids(r.columns.A.cards), [])
  assert.deepEqual(ids(r.columns.B.cards), ['b1', 'L1'])
  assert.equal(r.columns.B.cards[1].version, 4, 'the confirmed version')
})

test('counts after a newer overview: adjusted only while the fresh data still has the card in its source', () => {
  const L1 = card('L1', 100)
  const ctx = { boardId: 'board1', generation: 'g2' } // the move was made in g1
  const o = start(emptyOverlay, L1)
  const stillInSource = applyMoveOverlay([col('A', [L1], { count: 4 }), col('B', [], { count: 1 })], o, ctx)
  assert.deepEqual([stillInSource.columns.A.count, stillInSource.columns.B.count], [3, 2])
  const alreadyMoved = applyMoveOverlay([col('A', [], { count: 3 }), col('B', [L1], { count: 2 })], o, ctx)
  assert.deepEqual([alreadyMoved.columns.A.count, alreadyMoved.columns.B.count], [3, 2], 'the server counts already include it')
  const notLoaded = applyMoveOverlay([col('A', [], { count: 3, hasMore: true }), col('B', [], { count: 2 })], o, ctx)
  assert.deepEqual([notLoaded.columns.A.count, notLoaded.columns.B.count], [3, 2], 'unknown place: the server counts stand')
  const sameSnapshot = applyMoveOverlay([col('A', [], { count: 4, hasMore: true }), col('B', [], { count: 1 })], o, { boardId: 'board1', generation: 'g1' })
  assert.deepEqual([sameSnapshot.columns.A.count, sameSnapshot.columns.B.count], [3, 2], 'same snapshot: the counts predate the move')
})

test('a count never goes below zero', () => {
  const L1 = card('L1', 100)
  const r = applyMoveOverlay([col('A', [L1], { count: 0 }), col('B', [], { count: 0 })], start(emptyOverlay, L1), { boardId: 'board1', generation: 'g1' })
  assert.deepEqual([r.columns.A.count, r.columns.B.count], [0, 1])
})

test('a move is never shown in the hand-off column', () => {
  const L1 = card('L1', 100)
  const columns = [col('A', [L1]), col('handoff', [], { kind: 'handoff', key: null })]
  const r = applyMoveOverlay(columns, start(emptyOverlay, L1, 'A', 'handoff'), { boardId: 'board1', generation: 'g1' })
  assert.deepEqual(ids(r.columns.handoff.cards), [])
})

test('generation reset: a new snapshot clears settled moves, after which the server data shows as is', () => {
  const L1 = card('L1', 100)
  const o = confirmMove(start(emptyOverlay, L1), 'L1', 4, 1000)
  const settled = settleOverlay(o, 'board1', 1500)
  const fresh = [col('A', [], { count: 3 }), col('B', [card('b1', 200), { ...L1, version: 4 }], { count: 6 })]
  const r = applyMoveOverlay(fresh, settled, { boardId: 'board1', generation: 'g2' })
  assert.deepEqual([ids(r.columns.B.cards), r.columns.A.count, r.columns.B.count, r.pending.size], [['b1', 'L1'], 3, 6, 0])
})

// --- failures ------------------------------------------------------------------------------------

const err = (status, code, detail = 'Server says.', extra = {}) => new ApiError(detail, status, { code, ...extra })

test('error classification: what each refusal does', () => {
  const c = (e) => { const f = classifyMoveError(e); return [f.kind, f.refresh, f.disableDragging] }
  assert.deepEqual(c(err(400, 'invalid_request')), ['invalid', 'none', false])
  assert.deepEqual(c(err(400, 'stage_not_on_board')), ['invalid', 'none', false])
  assert.deepEqual(c(err(400, 'stage_inactive')), ['invalid', 'none', false])
  assert.deepEqual(c(new ApiError('You do not have permission to perform this action.', 403)), ['forbidden', 'none', true])
  assert.deepEqual(c(err(404, 'lead_not_found')), ['leadGone', 'views', false])
  assert.deepEqual(c(err(404, 'board_not_found')), ['destinationGone', 'boardsAndViews', false])
  assert.deepEqual(c(err(404, 'stage_not_found')), ['destinationGone', 'boardsAndViews', false])
  assert.deepEqual(c(err(409, 'version_conflict', 'Changed.', { currentVersion: 5 })), ['conflict', 'views', false])
  assert.deepEqual(c(err(409, 'move_form_unavailable', 'd', { gate: { key: 'k', requires: [] } })), ['gate', 'none', false])
  assert.deepEqual(c(err(409, 'pre_operation_hold_off')), ['hold', 'none', false])
  // D1a-2a: an automation-only destination (backend apps/pipelines/automation.py); the board list is read again.
  assert.deepEqual(c(err(409, 'stage_automation_only', 'Leads enter Responding through automation only, so the lead was not moved.', { gate: null })), ['automationOnly', 'boardsAndViews', false])
  assert.equal(classifyMoveError(err(409, 'stage_automation_only', 'Leads enter Responding through automation only, so the lead was not moved.')).message,
    'Leads enter Responding through automation only, so the lead was not moved.', 'the server detail')
  assert.equal(classifyMoveError(err(409, 'stage_automation_only', '')).message, 'Leads enter that stage through automation only, so the lead was not moved.')
  assert.deepEqual(c(err(401, 'token_invalid')), ['sessionEnded', 'none', false])
  assert.deepEqual(c(err(429, 'throttled')), ['invalid', 'none', false], 'throttled: refused before the view, not applied')
})

test('ambiguous results: no answer, a server failure, or an unreadable 2xx answer', () => {
  for (const e of [new ApiError("Can't reach the server.", 0), err(0, 'aborted'), err(500, 'error'), err(502, 'error'), err(504, 'error'), err(200, 'bad_response'), new Error('x'), null]) {
    assert.equal(classifyMoveError(e).kind, 'ambiguous', String(e?.status))
  }
})

test('messages: the server detail for 400 and the hold, the gate requirements, no permission internals', () => {
  assert.equal(classifyMoveError(err(400, 'stage_not_on_board', 'The stage is not on that board.')).message, 'The stage is not on that board.')
  assert.equal(classifyMoveError(err(400, 'invalid_request', '  ')).message, "The lead wasn't moved.")
  const gate = classifyMoveError(err(409, 'move_form_unavailable', 'This move needs a form that is not available yet, so the lead was not moved.', { gate: { key: 'under_contract', requires: ['deal_type', 'contract_price', 'projected_fee', 'operation_rep', 'tc'] } }))
  assert.equal(gate.message, 'This move needs a form that is not available yet, so the lead was not moved. It requires: deal type, contract price, projected fee, operation rep, TC.')
  assert.deepEqual(gate.gate, { key: 'under_contract', requires: ['deal_type', 'contract_price', 'projected_fee', 'operation_rep', 'tc'] })
  assert.equal(classifyMoveError(err(409, 'pre_operation_hold_off', 'Moves into Under Contract, Pre Operation are refused while Pre-Operation hold is off.')).message, 'Moves into Under Contract, Pre Operation are refused while Pre-Operation hold is off.')
  assert.equal(classifyMoveError(new ApiError('You do not have permission: leads.edit', 403)).message, "You don't have permission to move leads.")
  assert.deepEqual(['arv', 'cash_mao', 'novation_mao', 'tc', 'asking_price'].map(requirementLabel), ['ARV', 'cash MAO', 'novation MAO', 'TC', 'asking price'])
})

// --- reconciliation ------------------------------------------------------------------------------

const attempt = { companyId: CID, leadId: LID, boardId: BID, fromStageId: S_NEW, toStageId: S_DISC, expectedVersion: 3 }

const AT_NEW = { id: S_NEW, key: 'new_leads', name: 'New Leads' }
const AT_DISC = { id: S_DISC, key: 'discovery', name: 'Discovery' }

test('reconciliation: moved only on the target board and stage at expected + 1; any other version changed; the expected version inconclusive', () => {
  const OTHER_BOARD = { id: 'board-other', key: 'other', name: 'Other' }
  assert.equal(reconcileMove(attempt, detail({ stage: AT_DISC, version: 4 })), 'moved', 'target, exactly expected + 1')
  assert.equal(reconcileMove(attempt, detail({ board: OTHER_BOARD, stage: AT_DISC, version: 4 })), 'changed', 'expected + 1 but on another board: not this move')
  assert.equal(reconcileMove(attempt, detail({ stage: AT_DISC, version: 5 })), 'changed', 'target, but more happened than this move')
  assert.equal(reconcileMove(attempt, detail({ stage: AT_NEW, version: 3 })), 'inconclusive', 'not applied YET: the POST may still be running')
  assert.equal(reconcileMove(attempt, detail({ stage: AT_DISC, version: 3 })), 'inconclusive', 'the expected version never proves anything')
  assert.equal(reconcileMove(attempt, detail({ stage: AT_NEW, version: 5 })), 'changed', 'same stage, newer version')
  assert.equal(reconcileMove(attempt, detail({ board: OTHER_BOARD, stage: { id: 'elsewhere', key: 'x', name: 'X' }, version: 4 })), 'changed', 'another board and stage')
  assert.equal(reconcileMove(attempt, detail({ id: 'another-lead', version: 4 })), 'unknown', 'not this lead')
  assert.equal(reconcileMove(attempt, null), 'unknown')
})

// --- runMove -------------------------------------------------------------------------------------

function effects(api) {
  const log = []
  return {
    log,
    fx: {
      post: api.post, get: api.get,
      confirmed: (v, stage) => log.push(`confirmed:${v}@${stage === S_DISC ? 'disc' : stage === S_NEW ? 'new' : stage}`),
      rolledBack: () => log.push('rolledBack'), unresolved: () => log.push('unresolved'),
      refreshViews: () => log.push('refreshViews'), refreshBoards: () => log.push('refreshBoards'),
      sleep: async (ms) => { log.push(`sleep:${ms}`) },
    },
  }
}

test('runMove: success confirms BEFORE asking for a refresh, and posts once', async () => {
  const api = fakeApi()
  const { log, fx } = effects(api)
  const outcome = await runMove(attempt, fx)
  assert.deepEqual(outcome, { kind: 'moved', version: 4, confirmedBy: 'response' })
  assert.deepEqual(log, ['confirmed:4@disc', 'refreshViews'])
  assert.deepEqual(api.posts, [{ path: `/companies/${CID}/leads/${LID}/move/`, body: { expected_version: 3, board: BID, stage: S_DISC } }])
  assert.equal(api.gets.length, 0)
  assert.equal(moveOutcomeMessage(outcome, 'Discovery'), 'Moved to Discovery')
})

test('runMove: refusals roll back and refresh as classified; nothing is retried', async () => {
  const cases = [
    [err(400, 'stage_not_on_board'), ['rolledBack']],
    [new ApiError('No.', 403), ['rolledBack']],
    [err(404, 'lead_not_found'), ['rolledBack', 'refreshViews']],
    [err(404, 'stage_not_found'), ['rolledBack', 'refreshBoards', 'refreshViews']],
    [err(409, 'version_conflict', 'Changed.', { currentVersion: 9 }), ['rolledBack', 'refreshViews']],
    [err(409, 'move_form_unavailable', 'd', { gate: { key: 'cold', requires: ['cold_reason'] } }), ['rolledBack']],
    [err(409, 'pre_operation_hold_off'), ['rolledBack']],
  ]
  for (const [error, expected] of cases) {
    const api = fakeApi({ post: async () => { throw error } })
    const { log, fx } = effects(api)
    const outcome = await runMove(attempt, fx)
    assert.equal(outcome.kind, 'refused', error.code)
    assert.deepEqual(log, expected, error.code)
    assert.equal(api.posts.length, 1, `${error.code}: one POST`)
    assert.equal(api.gets.length, 0, `${error.code}: no reconciliation for a definite refusal`)
  }
})

test('runMove: a gate refusal is never a success', async () => {
  const api = fakeApi({ post: async () => { throw err(409, 'move_form_unavailable', 'This move needs a form.', { gate: { key: 'offers_made', requires: ['deal_type', 'offer_amount'] } }) } })
  const { log, fx } = effects(api)
  const outcome = await runMove(attempt, fx)
  assert.equal(outcome.kind, 'refused')
  assert.ok(!log.some((x) => x.startsWith('confirmed')))
  assert.equal(moveOutcomeMessage(outcome, 'Offers Made'), 'This move needs a form. It requires: deal type, offer amount.')
})

/** GET answers in order; past the list, the last one repeats. */
const reads = (...answers) => { let i = 0; return async () => { const a = answers[Math.min(i++, answers.length - 1)]; if (a instanceof Error) throw a; return a } }
const offline = () => new ApiError("Can't reach the server.", 0)

test('runMove: ambiguous results are reconciled by reading the lead, never by a second POST', async () => {
  const scenarios = [
    ['target at expected + 1: this move', [detail({ stage: AT_DISC, version: 4 })],
      ['confirmed:4@disc', 'refreshViews'], { kind: 'moved', version: 4, confirmedBy: 'reconciliation' }, 1],
    ['target at another version: changed, shown as the server has it', [detail({ stage: AT_DISC, version: 6 })],
      ['confirmed:6@disc', 'refreshViews'], { kind: 'changed', version: 6, stageId: S_DISC }, 1],
    ['another stage: changed', [detail({ stage: { id: 'st-x', key: 'x', name: 'X' }, version: 5 })],
      ['confirmed:5@st-x', 'refreshViews'], { kind: 'changed', version: 5, stageId: 'st-x' }, 1],
    ['source then target: the POST was still committing', [detail({ stage: AT_NEW, version: 3 }), detail({ stage: AT_DISC, version: 4 })],
      [`sleep:${RECHECK_DELAY_MS}`, 'confirmed:4@disc', 'refreshViews'], { kind: 'moved', version: 4, confirmedBy: 'reconciliation' }, 2],
    ['source twice: unresolved, still locked, never reported as failed', [detail({ stage: AT_NEW, version: 3 })],
      [`sleep:${RECHECK_DELAY_MS}`, 'unresolved', 'refreshViews'], { kind: 'unresolved' }, 2],
    ['the read fails: unresolved', [offline()],
      ['unresolved', 'refreshViews'], { kind: 'unresolved' }, 1],
    ['the lead is not found: unresolved', [err(404, 'lead_not_found')],
      ['unresolved', 'refreshViews'], { kind: 'unresolved' }, 1],
  ]
  for (const failure of [offline(), err(502, 'error'), err(503, 'error'), err(200, 'bad_response')]) {
    for (const [name, answers, expectedLog, expected, gets] of scenarios) {
      const api = fakeApi({ post: async () => { throw failure }, get: reads(...answers) })
      const { log, fx } = effects(api)
      const outcome = await runMove(attempt, fx)
      const label = `${failure.status}: ${name}`
      assert.deepEqual(outcome, expected, label)
      assert.deepEqual(log, expectedLog, label)
      assert.equal(api.posts.length, 1, `${label}: exactly one POST`)
      assert.deepEqual(api.gets.map((g) => g.path), Array(gets).fill(`/companies/${CID}/leads/${LID}/`), `${label}: ${gets} read(s)`)
      assert.ok(['moved', 'changed', 'unresolved'].includes(outcome.kind), `${label}: an unconfirmed move is never declared failed`)
    }
  }
})

test('recheckUnresolved: only a read that establishes a move or a change releases; never a POST', async () => {
  const cases = [
    ['target at expected + 1: confirmed', detail({ stage: AT_DISC, version: 4 }), ['confirmed:4@disc', 'refreshViews'], { kind: 'moved', version: 4, confirmedBy: 'reconciliation' }],
    ['another board and stage, another version: changed', detail({ board: { id: 'b2', key: 'b2', name: 'B2' }, stage: { id: 'st-x', key: 'x', name: 'X' }, version: 9 }), ['confirmed:9@st-x', 'refreshViews'], { kind: 'changed', version: 9, stageId: 'st-x' }],
    ['source, original version: still unresolved', detail({ stage: AT_NEW, version: 3 }), [], { kind: 'unresolved' }],
    ['404: still unresolved', err(404, 'lead_not_found'), [], { kind: 'unresolved' }],
    ['no connection: still unresolved', offline(), [], { kind: 'unresolved' }],
  ]
  for (const [name, answer, expectedLog, expected] of cases) {
    const api = fakeApi({ get: reads(answer) })
    const { log, fx } = effects(api)
    assert.deepEqual(await recheckUnresolved(attempt, fx), expected, name)
    assert.deepEqual(log, expectedLog, `${name}: nothing touched unless established`)
    assert.deepEqual([api.posts.length, api.gets.length], [0, 1], `${name}: one GET, no POST`)
  }
})

test('unresolved moves keep the lead locked, show the server data as is, and no board overview ever releases them', () => {
  const columns = [
    { id: 'st-new', kind: 'stage', key: 'new_leads', name: 'New Leads', count: 2, cards: [{ id: LID, number: 1042, createdAt: 2, version: 3, stage: AT_NEW }, { id: 'L2', number: 1041, createdAt: 1, version: 1, stage: AT_NEW }], hasMore: false },
    { id: 'st-disc', kind: 'stage', key: 'discovery', name: 'Discovery', count: 0, cards: [], hasMore: false },
  ]
  let o = startMove(emptyOverlay, { leadId: LID, boardId: BID, generation: 'g1', fromColumnId: 'st-new', toColumnId: 'st-disc', card: columns[0].cards[0] })
  o = markUnresolved(o, LID, 1000)
  assert.ok(isMoveLocked(o, LID))
  assert.equal(startMove(o, { leadId: LID, boardId: BID, generation: 'g1', fromColumnId: 'st-new', toColumnId: 'st-disc', card: columns[0].cards[0] }), null, 'no second move')
  const shown = applyMoveOverlay(columns, o, { boardId: BID, generation: 'g1' })
  assert.deepEqual(shown.columns['st-new'].cards.map((c) => c.id), [LID, 'L2'], 'where the server has it')
  assert.deepEqual([shown.columns['st-new'].count, shown.columns['st-disc'].count], [2, 0], 'counts untouched')
  assert.deepEqual([...shown.pending], [LID], 'but busy')
  assert.deepEqual([...shown.unresolved], [LID], 'offered Check again')
  for (const at of [1001, 1000 + 30_000, 1000 + 3_600_000]) assert.equal(settleOverlay(o, BID, at), o, `an overview fetched at +${at - 1000} ms releases nothing`)
  assert.equal(settleOverlay(o, 'other-board', 10_000_000), o, 'nor one of another board')
  const confirmed = confirmMove(o, LID, 6, 2000, 'st-disc')
  assert.equal(confirmed.moves[LID].status, 'confirmed', 'a later read can still confirm it')
  assert.equal(confirmed.moves[LID].unresolvedAt, null)
})

test('a concurrent change is shown at the stage the server reports, with its version', () => {
  const card = { id: LID, number: 1042, createdAt: 2, version: 3, stage: AT_NEW }
  const columns = [
    { id: 'st-new', kind: 'stage', key: 'new_leads', name: 'New Leads', count: 1, cards: [card], hasMore: false },
    { id: 'st-disc', kind: 'stage', key: 'discovery', name: 'Discovery', count: 0, cards: [], hasMore: false },
    { id: 'st-pre', kind: 'stage', key: 'pre', name: 'Pre', count: 0, cards: [], hasMore: false },
  ]
  let o = startMove(emptyOverlay, { leadId: LID, boardId: BID, generation: 'g1', fromColumnId: 'st-new', toColumnId: 'st-disc', card })
  o = confirmMove(o, LID, 5, 10, 'st-pre')
  const shown = applyMoveOverlay(columns, o, { boardId: BID, generation: 'g1' })
  assert.deepEqual(shown.columns['st-pre'].cards.map((c) => [c.id, c.version, c.stage.id]), [[LID, 5, 'st-pre']])
  assert.deepEqual(shown.columns['st-disc'].cards, [])
  assert.deepEqual([shown.columns['st-new'].count, shown.columns['st-pre'].count], [0, 1])
})

test('outcome messages never claim an unconfirmed move succeeded, nor failed', () => {
  assert.equal(moveOutcomeMessage({ kind: 'moved', version: 4, confirmedBy: 'reconciliation' }, 'Discovery'), 'Moved to Discovery (confirmed after a connection problem)')
  assert.equal(moveOutcomeMessage({ kind: 'changed', version: 6, stageId: S_DISC }, 'Discovery'), 'This lead changed while the move was being processed. The board shows its current state.')
  assert.equal(moveOutcomeMessage({ kind: 'unresolved' }, 'Discovery'), 'The move outcome is still unknown. This lead remains locked until its current state can be confirmed.')
  assert.equal(UNRESOLVED_MESSAGE, moveOutcomeMessage({ kind: 'unresolved' }, 'X'))
  assert.doesNotMatch(UNRESOLVED_MESSAGE, /^Moved|wasn't|failed|latest/)
})

// --- the move reconciler (follow-ups of unresolved moves) ---------------------------------------

/** A fake clock for the reconciler: timers run only when the test advances it. */
function fakeClock() {
  let now = 0
  let seq = 0
  const timers = new Map()
  return {
    schedule: (run, ms) => { const id = ++seq; timers.set(id, { at: now + ms, run }); return () => timers.delete(id) },
    pending: () => timers.size,
    async advance(ms) {
      const until = now + ms
      for (;;) {
        const due = [...timers.entries()].filter(([, t]) => t.at <= until).sort((a, b) => a[1].at - b[1].at)[0]
        if (!due) break
        timers.delete(due[0])
        now = due[1].at
        due[1].run()
        for (let i = 0; i < 20; i++) await Promise.resolve() // let the read settle
      }
      now = until
    },
  }
}

function tracking(answers, a = attempt) {
  const api = fakeApi({ get: reads(...answers) })
  const { log, fx } = effects(api)
  const reports = []
  return { api, log, fx, reports, onOutcome: (o, info) => reports.push([o.kind, info.manual, info.exhausted]), attempt: a }
}

test('reconciler: bounded follow-ups at 30 s, 60 s and 120 s; inconclusive or failed reads keep the lock; then they stop', async () => {
  const clock = fakeClock()
  const r = createMoveReconciler({ schedule: clock.schedule })
  assert.deepEqual(FOLLOW_UP_DELAYS_MS, [30_000, 60_000, 120_000])
  const t = tracking([offline(), detail({ stage: AT_NEW, version: 3 }), err(404, 'lead_not_found')])
  assert.equal(r.track(t.attempt, t.fx, t.onOutcome), true)
  assert.equal(clock.pending(), 1)
  await clock.advance(29_999)
  assert.equal(t.api.gets.length, 0, 'nothing before 30 s')
  await clock.advance(1)
  assert.equal(t.api.gets.length, 1, 'first follow-up at 30 s (it fails)')
  await clock.advance(59_999)
  assert.equal(t.api.gets.length, 1)
  await clock.advance(1)
  assert.equal(t.api.gets.length, 2, 'second at +60 s (source, original version)')
  await clock.advance(120_000)
  assert.equal(t.api.gets.length, 3, 'third at +120 s (404)')
  await clock.advance(3_600_000)
  assert.equal(t.api.gets.length, 3, 'then no automatic reads at all: no loop')
  assert.equal(clock.pending(), 0)
  assert.equal(r.isTracked(CID, LID), true, 'still locked and followed up (Check again)')
  assert.deepEqual(t.reports, [['unresolved', false, false], ['unresolved', false, false], ['unresolved', false, true]])
  assert.deepEqual(t.log, [], 'nothing was changed: no rollback, no confirmation')
  assert.equal(t.api.posts.length, 0, 'never a POST')
})

test('reconciler: a failed read, then a read that establishes a change, releases only on the later read and stops the schedule', async () => {
  const clock = fakeClock()
  const r = createMoveReconciler({ schedule: clock.schedule })
  const t = tracking([offline(), detail({ stage: AT_NEW, version: 7 })])
  r.track(t.attempt, t.fx, t.onOutcome)
  await clock.advance(30_000)
  assert.equal(r.isTracked(CID, LID), true, 'the failed read releases nothing')
  assert.deepEqual(t.log, [])
  await clock.advance(60_000)
  assert.equal(r.isTracked(CID, LID), false, 'released by the read that established a change')
  assert.deepEqual(t.log, ['confirmed:7@new', 'refreshViews'])
  assert.deepEqual(t.reports.map((x) => x[0]), ['unresolved', 'changed'])
  assert.equal(clock.pending(), 0, 'no timer left')
  await clock.advance(1_000_000)
  assert.equal(t.api.gets.length, 2, 'no further reads')
  assert.equal(t.api.posts.length, 0)
})

test('reconciler: a confirmed move ends the follow-up', async () => {
  const clock = fakeClock()
  const r = createMoveReconciler({ schedule: clock.schedule })
  const t = tracking([detail({ stage: AT_DISC, version: 4 })])
  r.track(t.attempt, t.fx, t.onOutcome)
  await clock.advance(30_000)
  assert.deepEqual(t.reports, [['moved', false, false]])
  assert.deepEqual(t.log, ['confirmed:4@disc', 'refreshViews'])
  assert.equal(clock.pending(), 0)
  assert.equal(r.isTracked(CID, LID), false)
})

test('reconciler: one follow-up per lead: tracking again (a remounted page) adds no timer and no read', async () => {
  const clock = fakeClock()
  const r = createMoveReconciler({ schedule: clock.schedule })
  const t = tracking([detail({ stage: AT_NEW, version: 3 })])
  assert.equal(r.track(t.attempt, t.fx, t.onOutcome), true)
  assert.equal(r.track(t.attempt, t.fx, t.onOutcome), false)
  assert.equal(r.track({ ...t.attempt }, t.fx, t.onOutcome), false)
  assert.equal(clock.pending(), 1)
  await clock.advance(30_000)
  assert.equal(t.api.gets.length, 1)
})

test('reconciler: Check again reads at once, shares a read in flight, keeps one timer, and releases only on evidence', async () => {
  const clock = fakeClock()
  const r = createMoveReconciler({ schedule: clock.schedule })
  let release
  const answers = [detail({ stage: AT_NEW, version: 3 }), detail({ stage: AT_DISC, version: 4 })]
  let i = 0
  const api = fakeApi({ get: () => (i++ === 0 ? new Promise((resolve) => { release = () => resolve(answers[0]) }) : Promise.resolve(answers[1])) })
  const { log, fx } = effects(api)
  const reports = []
  r.track(attempt, fx, (o, info) => reports.push([o.kind, info.manual]))
  const a = r.checkNow(CID, LID)
  const b = r.checkNow(CID, LID)
  assert.equal(a, b, 'a second click shares the read in flight')
  assert.equal(api.gets.length, 1)
  assert.equal(clock.pending(), 0, 'the scheduled read was replaced')
  release()
  assert.deepEqual(await a, { kind: 'unresolved' })
  assert.equal(clock.pending(), 1, 'scheduled again, once')
  assert.equal(r.isTracked(CID, LID), true)
  assert.deepEqual(await r.checkNow(CID, LID), { kind: 'moved', version: 4, confirmedBy: 'reconciliation' })
  assert.deepEqual(reports, [['unresolved', true], ['moved', true]])
  assert.deepEqual(log, ['confirmed:4@disc', 'refreshViews'])
  assert.equal(clock.pending(), 0)
  assert.equal(r.checkNow(CID, LID), null, 'nothing left to check')
  assert.equal(api.posts.length, 0)
})

test('reconciler: two unresolved leads, and two companies, are followed up independently', async () => {
  const clock = fakeClock()
  const r = createMoveReconciler({ schedule: clock.schedule })
  const a = tracking([detail({ stage: AT_DISC, version: 4 })])
  const b = tracking([detail({ id: 'L-B', stage: AT_NEW, version: 3 })], { ...attempt, leadId: 'L-B' })
  const c = tracking([detail({ stage: AT_NEW, version: 3 })], { ...attempt, companyId: 'company-2' })
  for (const t of [a, b, c]) assert.equal(r.track(t.attempt, t.fx, t.onOutcome), true)
  assert.equal(clock.pending(), 3)
  await clock.advance(30_000)
  assert.deepEqual([a.reports, b.reports, c.reports].map((x) => x.map((y) => y[0])), [['moved'], ['unresolved'], ['unresolved']])
  assert.equal(r.isTracked(CID, LID), false)
  assert.equal(r.isTracked(CID, 'L-B'), true)
  assert.equal(r.isTracked('company-2', LID), true, 'the same lead id in another company is its own follow-up')
  assert.deepEqual(b.api.gets.map((g) => g.path), [`/companies/${CID}/leads/L-B/`])
  assert.deepEqual(c.api.gets.map((g) => g.path), [`/companies/company-2/leads/${LID}/`])
  assert.equal(clock.pending(), 2)
  for (const t of [a, b, c]) assert.equal(t.api.posts.length, 0)
})

// --- D2.2c gated moves (Cancelled): form, request id and the new refusals ------------------------

const CAT = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000001'
const RSN = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000011'
const REQ = 'bbbbbbbb-bbbb-4bbb-8bbb-000000000001'
const S_CANC = '33333333-3333-4333-8333-000000000009'
const AT_CANC = { id: S_CANC, key: 'cancelled', name: 'Cancelled' }
const FORM = { gate: 'cancelled', category: CAT, reason: RSN }
const gatedAttempt = { ...attempt, toStageId: S_CANC, form: FORM, requestId: REQ }

test('moveLead sends form and request_id only when given (a plain move is unchanged)', async () => {
  const api = fakeApi()
  await moveLead(api.post, CID, LID, { expected_version: 3, board: BID, stage: S_CANC, form: { gate: 'cancelled', category: CAT, reason: null }, request_id: REQ })
  assert.deepEqual(api.posts[0].body, { expected_version: 3, board: BID, stage: S_CANC, form: { gate: 'cancelled', category: CAT, reason: null }, request_id: REQ })
  await moveLead(api.post, CID, LID, { expected_version: 3, board: BID, stage: S_DISC, form: undefined, request_id: undefined })
  assert.deepEqual(Object.keys(api.posts[1].body), ['expected_version', 'board', 'stage'])
})

test('runMove (gated): posts the form and request id once; confirms at the stage the server returns', async () => {
  const api = fakeApi({ post: async () => detail({ stage: AT_CANC, version: 4 }) })
  const { log, fx } = effects(api)
  const outcome = await runMove(gatedAttempt, fx)
  assert.deepEqual(outcome, { kind: 'moved', version: 4, confirmedBy: 'response' })
  assert.deepEqual(api.posts, [{ path: `/companies/${CID}/leads/${LID}/move/`, body: { expected_version: 3, board: BID, stage: S_CANC, form: FORM, request_id: REQ } }])
  assert.deepEqual(log, [`confirmed:4@${S_CANC}`, 'refreshViews'])
})

test('runMove: a request id is never sent without a form', async () => {
  const api = fakeApi()
  const { fx } = effects(api)
  await runMove({ ...attempt, requestId: REQ }, fx)
  assert.deepEqual(Object.keys(api.posts[0].body), ['expected_version', 'board', 'stage'])
})

test('runMove (gated): a replay (200, the current lead) confirms like a first answer', async () => {
  // The Idempotent-Replay header is not readable here; the body is the lead after the stored move.
  const api = fakeApi({ post: async () => detail({ stage: AT_CANC, version: 4 }) })
  const { log, fx } = effects(api)
  const outcome = await runMove(gatedAttempt, fx)
  assert.equal(outcome.kind, 'moved')
  assert.equal(api.posts.length, 1)
  assert.deepEqual(log, [`confirmed:4@${S_CANC}`, 'refreshViews'])
})

test('runMove (gated): an ambiguous answer is reconciled by reads only; the attempt keeps its request id', async () => {
  const api = fakeApi({ post: async () => { throw offline() }, get: reads(detail({ stage: AT_NEW, version: 3 })) })
  const { log, fx } = effects(api)
  const outcome = await runMove(gatedAttempt, fx)
  assert.deepEqual(outcome, { kind: 'unresolved' })
  assert.equal(api.posts.length, 1, 'never a second POST')
  assert.equal(api.gets.length, 2)
  assert.deepEqual(log, [`sleep:${RECHECK_DELAY_MS}`, 'unresolved', 'refreshViews'])
  assert.equal(gatedAttempt.requestId, REQ)
  // A later read finding the lead in Cancelled at expected + 1 establishes the move.
  const later = fakeApi({ get: reads(detail({ stage: AT_CANC, version: 4 })) })
  const { fx: fx2 } = effects(later)
  assert.equal((await recheckUnresolved(gatedAttempt, fx2)).kind, 'moved')
  assert.equal(later.posts.length, 0)
})

test('error classification (D2.2c): form required, form invalid, gate mismatch, request id conflict', () => {
  const required = classifyMoveError(err(409, 'move_form_required', 'This move needs its form.', { gate: { key: 'cancelled', supported: true, requires: ['category'] } }))
  assert.deepEqual([required.kind, required.refresh, required.disableDragging], ['formRequired', 'none', false])
  assert.deepEqual(required.gate, { key: 'cancelled', supported: true, requires: ['category'] })

  const invalid = classifyMoveError(err(400, 'move_form_invalid', 'The form is not valid.', { fields: { reason: [{ code: 'option_disabled' }], note: [{ code: 'required' }] } }))
  assert.deepEqual([invalid.kind, invalid.refresh], ['formInvalid', 'none'])
  assert.deepEqual(invalid.fields, { reason: 'option_disabled', note: 'required' })

  // unknown_field is a contract mismatch, not a correctable field error (review L4).
  const unknown = classifyMoveError(err(400, 'unknown_field', 'Unknown form field(s): x.'))
  assert.deepEqual([unknown.kind, unknown.refresh, unknown.fields], ['formUnsupported', 'none', undefined])
  assert.equal(unknown.message, "This move's form doesn't match what the server expects, so the lead was not moved. Reload the page and try again.")

  const mismatch = classifyMoveError(err(409, 'gate_mismatch', 'Server words.', { gate: { key: 'cancelled', requires: [] } }))
  assert.deepEqual([mismatch.kind, mismatch.refresh], ['gateMismatch', 'boardsAndViews'])

  const conflict = classifyMoveError(err(409, 'request_id_conflict', 'That request id was used for another move.'))
  assert.deepEqual([conflict.kind, conflict.refresh, conflict.message], ['requestConflict', 'none', 'That request id was used for another move.'])
})

test('keepsDialogOpen: only a refused form or a request id conflict keep the dialog', () => {
  const kinds = (e) => keepsDialogOpen(classifyMoveError(e))
  assert.equal(kinds(err(400, 'move_form_invalid', 'x', { fields: { category: [{ code: 'required' }] } })), true)
  assert.equal(kinds(err(400, 'unknown_field')), false, 'a contract refusal closes the dialog (resubmitting would repeat it)')
  assert.equal(kinds(err(409, 'request_id_conflict')), true)
  for (const e of [err(409, 'version_conflict', 'c', { currentVersion: 5 }), new ApiError('No.', 403), err(404, 'lead_not_found'), err(409, 'gate_mismatch'), err(409, 'move_form_required'), err(400, 'invalid_request')]) {
    assert.equal(kinds(e), false, e.code ?? e.status)
  }
})

test('runMove (gated): refusals roll back with the classified refresh; nothing is retried', async () => {
  const cases = [
    [err(400, 'move_form_invalid', 'x', { fields: { reason: [{ code: 'option_disabled' }] } }), ['rolledBack']],
    [err(409, 'request_id_conflict'), ['rolledBack']],
    [err(400, 'unknown_field'), ['rolledBack']],
    [err(409, 'gate_mismatch'), ['rolledBack', 'refreshBoards', 'refreshViews']],
    [err(409, 'version_conflict', 'Changed.', { currentVersion: 7 }), ['rolledBack', 'refreshViews']],
    [new ApiError('No.', 403), ['rolledBack']],
    [err(404, 'lead_not_found'), ['rolledBack', 'refreshViews']],
  ]
  for (const [error, expected] of cases) {
    const api = fakeApi({ post: async () => { throw error } })
    const { log, fx } = effects(api)
    const outcome = await runMove(gatedAttempt, fx)
    const label = error.code ?? String(error.status)
    assert.equal(outcome.kind, 'refused', label)
    assert.deepEqual(log, expected, label)
    assert.equal(api.posts.length, 1, label)
    assert.equal(api.gets.length, 0, label)
  }
})
