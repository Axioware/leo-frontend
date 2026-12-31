// D1a-2 Lead Detail stage picker: the pure model (lib/stage-picker.ts). The fixture is GET boards/
// exactly as the backend shapes it (apps/pipelines/serializers.py): Operations boards first (kind,
// then position), every stage with manual_move (false only for Cold Leads Responding / Resurfaced).
// Run: npm run test:board   (Node 24 loads the real TypeScript modules by stripping their types)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  blockReason, buildPicker, chooseBoard, enterTarget, initialNav, isSelectable, leadMoveMessage, navEntries, navForSearch,
  normalizeSearch, searchPicker, stageOf, stageRestriction, stepBoard, stepStage,
} from '../src/lib/stage-picker.ts'

const st = (boardKey, key, name, position, over = {}) => ({
  id: `${boardKey}:${key}`, key, name, position, color: '', built_in: true, is_protected: false, is_active: true, manual_move: true, move_restriction: null, ...over,
})
// D1a-2b: move_restriction exactly as the backend sends it (apps/pipelines/serializers.py).
const AI = (name) => ({ manual_move: false, move_restriction: { kind: 'automation_only', code: 'stage_automation_only', gate: null, detail: `Leads enter ${name} through automation only.` } })
const HOLD_DETAIL = 'Moves into Under Contract, Pre Operation are refused while Pre-Operation hold is off.'
const HELD = { move_restriction: { kind: 'operational_hold', code: 'pre_operation_hold_off', gate: 'pre_operation_hold', detail: HOLD_DETAIL } }
const bd = (key, name, kind, position, stages, over = {}) => ({
  id: `b:${key}`, key, name, kind, position, built_in: true, is_active: true, stages: stages.map(([k, n, o], i) => st(key, k, n, i, o)), ...over,
})
// The API's order: operations first.
const BOARDS = [
  bd('under_contract', 'Under Contract', 'operations', 4, [['under_contract', 'Under Contract'], ['agent_needed', 'Agent Needed'], ['in_escrow', 'In Escrow'], ['contingent_inspection', 'Contingent (Inspection)'], ['cancel', 'Cancel']]),
  bd('canceled_and_stuck', 'Canceled & Stuck', 'operations', 5, [['resolved_soon', 'Resolved Soon'], ['stuck', 'Stuck'], ['cancelled', 'Cancelled']]),
  bd('closed', 'Closed', 'operations', 6, [['closed', 'Closed']]),
  bd('active_leads', 'Active Leads', 'sales', 0, [['new_leads', 'New Leads'], ['discovery', 'Discovery'], ['contact_made', 'Contact Made'], ['due_dilligence', 'Due Dilligence'],
    ['offer_ready', 'Offer Ready'], ['offers_made', 'Offers Made'], ['under_contract_pre_operation', 'Under Contract, Pre Operation', HELD]]),
  bd('on_market', 'On Market', 'sales', 1, [['new_leads', 'New Leads'], ['no_contact_made', 'No Contact Made'], ['contact_made', 'Contact Made']]),
  bd('cold_leads', 'Cold Leads', 'sales', 2, [['unresponsive', 'Unresponsive'], ['nurture', 'Nurture'], ['responding', 'Responding', AI('Responding')],
    ['resurfaced', 'Resurfaced', AI('Resurfaced')], ['offer_made_cold', 'Offer Made Cold']]),
  bd('dead_leads', 'Dead Leads', 'sales', 3, [['sold', 'Sold'], ['not_selling', 'Not Selling'], ['dead', 'Dead']]),
]
const AT_DISCOVERY = { boardId: 'b:active_leads', stageId: 'active_leads:discovery' }
const names = (stages) => stages.map((s) => s.name)
const blocks = (board) => board.stages.map((s) => [s.key, s.block])

test('boards in LEO order: Sales first, then Operations, each by position; stages by position', () => {
  const m = buildPicker(BOARDS, AT_DISCOVERY)
  assert.deepEqual(m.boards.map((b) => b.name), ['Active Leads', 'On Market', 'Cold Leads', 'Dead Leads', 'Under Contract', 'Canceled & Stuck', 'Closed'])
  assert.deepEqual(names(m.boards[0].stages), ['New Leads', 'Discovery', 'Contact Made', 'Due Dilligence', 'Offer Ready', 'Offers Made', 'Under Contract, Pre Operation'])
  // Stages listed out of position order are sorted by position.
  const shuffled = BOARDS.map((b) => ({ ...b, stages: [...b.stages].reverse() }))
  assert.deepEqual(names(buildPicker(shuffled, AT_DISCOVERY).boards[2].stages), ['Unresponsive', 'Nurture', 'Responding', 'Resurfaced', 'Offer Made Cold'])
  assert.deepEqual(buildPicker(null, AT_DISCOVERY).boards, [])
})

test('HERE, NOW and NEXT: the lead\'s board, its stage (not selectable), the next selectable stage', () => {
  const m = buildPicker(BOARDS, AT_DISCOVERY)
  assert.deepEqual(m.boards.map((b) => b.current), [true, false, false, false, false, false, false])
  const discovery = stageOf(m, 'active_leads:discovery')
  assert.equal(discovery.block, 'current')
  assert.equal(isSelectable(discovery), false)
  assert.equal(m.nextId, 'active_leads:contact_made')
  assert.equal(stageOf(m, 'active_leads:contact_made').next, true)
  assert.equal(m.boards.flatMap((b) => b.stages).filter((s) => s.next).length, 1, 'one NEXT')
  // At the last selectable stage there is no NEXT (Pre-dispo after Offers Made is greyed out).
  assert.equal(buildPicker(BOARDS, { boardId: 'b:active_leads', stageId: 'active_leads:offers_made' }).nextId, null)
  assert.equal(buildPicker(BOARDS, { boardId: 'b:closed', stageId: 'closed:closed' }).nextId, null)
  // NEXT skips AI-only columns: from Nurture, the next selectable is Offer Made Cold.
  assert.equal(buildPicker(BOARDS, { boardId: 'b:cold_leads', stageId: 'cold_leads:nurture' }).nextId, 'cold_leads:offer_made_cold')
})

test('D1a-2b restrictions come from move_restriction: both kinds, the server\'s sentence, never a name or a key', () => {
  const m = buildPicker(BOARDS, AT_DISCOVERY)
  assert.deepEqual(blocks(m.boards[2]), [['unresponsive', null], ['nurture', null], ['responding', 'automation'], ['resurfaced', 'automation'], ['offer_made_cold', null]])
  assert.equal(stageOf(m, 'active_leads:under_contract_pre_operation').block, 'hold')
  assert.equal(blockReason(stageOf(m, 'cold_leads:responding')), 'Leads enter Responding through automation only.')
  assert.equal(blockReason(stageOf(m, 'cold_leads:resurfaced')), 'Leads enter Resurfaced through automation only.')
  assert.equal(blockReason(stageOf(m, 'active_leads:under_contract_pre_operation')), HOLD_DETAIL)
  assert.equal(blockReason(stageOf(m, 'active_leads:discovery')), 'The lead is in this column now.')
  assert.equal(blockReason(stageOf(m, 'cold_leads:nurture')), null)
  // Exactly the three restricted stages are greyed out (besides NOW); gated destinations are offered.
  const greyed = m.boards.flatMap((b) => b.stages).filter((s) => s.block && s.block !== 'current').map((s) => `${s.boardKey}/${s.key}`)
  assert.deepEqual(greyed, ['active_leads/under_contract_pre_operation', 'cold_leads/responding', 'cold_leads/resurfaced'])
  for (const id of ['cold_leads:unresponsive', 'dead_leads:sold', 'dead_leads:not_selling', 'dead_leads:dead', 'canceled_and_stuck:cancelled', 'active_leads:offers_made', 'under_contract:in_escrow']) {
    assert.equal(isSelectable(stageOf(m, id)), true, id)
  }
})

test('D1a-2b no hard-coded Pre Dispo: the same keys without metadata are offered; any stage with a hold is greyed out', () => {
  const unheld = BOARDS.map((b) => ({ ...b, stages: b.stages.map((s) => ({ ...s, move_restriction: null })) }))
  const u = buildPicker(unheld, AT_DISCOVERY)
  assert.equal(stageOf(u, 'active_leads:under_contract_pre_operation').block, null, 'active_leads/under_contract_pre_operation is not special by its keys')
  assert.equal(stageOf(u, 'cold_leads:responding').block, 'automation', 'manual_move:false alone (a D1a-2a backend) is still AI ONLY')
  // The server holds another column: greyed out with its sentence, wherever it is.
  const other = BOARDS.map((b) => (b.key !== 'on_market' ? b : { ...b, stages: b.stages.map((s) => (s.key === 'contact_made'
    ? { ...s, move_restriction: { kind: 'operational_hold', code: 'pre_operation_hold_off', gate: 'some_hold', detail: 'Held for now.' } } : s)) }))
  const o = buildPicker(other, AT_DISCOVERY)
  assert.equal(stageOf(o, 'on_market:contact_made').block, 'hold')
  assert.equal(blockReason(stageOf(o, 'on_market:contact_made')), 'Held for now.')
  // An automation-only restriction wins over manual_move: true (the restriction decides).
  assert.equal(stageRestriction({ manual_move: true, move_restriction: { kind: 'automation_only', code: 'stage_automation_only', gate: null, detail: 'x' } }).block, 'automation')
  // Renamed stages keep their restriction; a stage NAMED "Responding" without one is offered.
  const renamed = BOARDS.map((b) => (b.key !== 'cold_leads' ? b : { ...b, stages: b.stages.map((s) => (s.key === 'responding' ? { ...s, name: 'Talking' } : s.key === 'nurture' ? { ...s, name: 'Responding' } : s)) }))
  const r = buildPicker(renamed, AT_DISCOVERY)
  assert.equal(stageOf(r, 'cold_leads:responding').block, 'automation')
  assert.equal(stageOf(r, 'cold_leads:nurture').block, null)
})

test('D1a-2b missing or malformed metadata restricts nothing; an unknown well-formed kind is honoured', () => {
  const ok = { manual_move: true }
  for (const bad of [undefined, null, 'operational_hold', 42, true, [], {}, { kind: 'operational_hold' }, { code: 'pre_operation_hold_off' },
    { kind: '', code: 'pre_operation_hold_off' }, { kind: 'operational_hold', code: 7 }, { kind: 5, code: 'x' }]) {
    assert.equal(stageRestriction({ ...ok, move_restriction: bad }), null, JSON.stringify(bad) ?? 'undefined')
  }
  assert.deepEqual(stageRestriction({ manual_move: false, move_restriction: { nonsense: 1 } }), { block: 'automation', detail: null }, 'manual_move:false still counts')
  assert.deepEqual(stageRestriction({ move_restriction: { kind: 'automation_only', code: 'stage_automation_only', gate: null } }), { block: 'automation', detail: null }, 'no detail: a generic sentence')
  assert.deepEqual(stageRestriction({ move_restriction: { kind: 'operational_hold', code: 'pre_operation_hold_off', gate: 'pre_operation_hold', detail: '  ' } }), { block: 'hold', detail: null })
  // A kind this client does not know yet: the server says every move is refused; greyed out, its sentence shown.
  assert.deepEqual(stageRestriction({ move_restriction: { kind: 'compliance_lock', code: 'compliance_locked', gate: null, detail: 'Locked by compliance.' } }), { block: 'restricted', detail: 'Locked by compliance.' })
  assert.deepEqual(stageRestriction({ move_restriction: { kind: 'toString', code: 'x' } }), { block: 'restricted', detail: null }, 'no prototype lookups')
  const weird = BOARDS.map((b) => ({ ...b, stages: b.stages.map((s) => (s.key === 'contact_made' ? { ...s, move_restriction: { kind: 'compliance_lock', code: 'c', gate: null, detail: '' } } : s)) }))
  const w = buildPicker(weird, AT_DISCOVERY)
  assert.equal(blockReason(stageOf(w, 'active_leads:contact_made')), 'Leads cannot be moved into this column by hand.')
  assert.equal(w.nextId, 'active_leads:due_dilligence', 'NEXT skips it')
  // A malformed restriction on the Pre Dispo keys: offered (nothing invented); the server still refuses with its 409.
  const broken = BOARDS.map((b) => ({ ...b, stages: b.stages.map((s) => (s.key === 'under_contract_pre_operation' ? { ...s, move_restriction: 'hold' } : s)) }))
  assert.equal(stageOf(buildPicker(broken, AT_DISCOVERY), 'active_leads:under_contract_pre_operation').block, null)
  // The current stage is NOW even when restricted (a lead automation put in Responding).
  const there = buildPicker(BOARDS, { boardId: 'b:cold_leads', stageId: 'cold_leads:responding' })
  assert.deepEqual([stageOf(there, 'cold_leads:responding').block, stageOf(there, 'cold_leads:responding').detail], ['current', null])
})

test('D1a-2b keyboard and search never reach a restricted column', () => {
  const m = buildPicker(BOARDS, { boardId: 'b:active_leads', stageId: 'active_leads:offer_ready' })
  let nav = initialNav(m)
  assert.equal(nav.highlightId, 'active_leads:offers_made')
  nav = stepStage(m, nav, null, 1)
  assert.equal(nav.highlightId, 'active_leads:offers_made', '↓ stops before Pre Dispo')
  assert.equal(enterTarget(m, { boardId: 'b:active_leads', highlightId: 'active_leads:under_contract_pre_operation' }), null, 'Enter on Pre Dispo moves nowhere')
  const s = searchPicker(m, 'pre operation')
  assert.deepEqual(s.groups.flatMap((g) => g.stages).map((x) => [x.key, x.block]), [['under_contract_pre_operation', 'hold']], 'listed, greyed')
  assert.equal(navForSearch(m, s, nav).highlightId, null)
  assert.deepEqual(stepStage(m, navForSearch(m, s, nav), s, 1).highlightId, null)
  assert.deepEqual(navEntries(m, nav, searchPicker(m, 'r')).some((x) => x.block), false, 'search entries are only selectable columns')
})

test('inactive boards and stages are not offered; the lead\'s own inactive board or stage is still shown as NOW', () => {
  const withInactive = BOARDS.map((b) => (b.key === 'on_market' ? { ...b, is_active: false }
    : b.key === 'cold_leads' ? { ...b, stages: b.stages.map((s) => (s.key === 'nurture' ? { ...s, is_active: false } : s)) } : b))
  const m = buildPicker(withInactive, AT_DISCOVERY)
  assert.equal(m.boards.some((b) => b.key === 'on_market'), false)
  assert.equal(stageOf(m, 'cold_leads:nurture'), null)
  // The lead sits on an inactive stage of an inactive board: only that stage, as NOW.
  const onIt = buildPicker(withInactive, { boardId: 'b:on_market', stageId: 'on_market:no_contact_made' })
  const market = onIt.boards.find((b) => b.key === 'on_market')
  assert.deepEqual(blocks(market), [['no_contact_made', 'current']])
  const inactiveStage = buildPicker(withInactive, { boardId: 'b:cold_leads', stageId: 'cold_leads:nurture' })
  assert.equal(stageOf(inactiveStage, 'cold_leads:nurture').block, 'current')
})

test('search: every column of every board, grouped by board in picker order, with a count per board', () => {
  const m = buildPicker(BOARDS, AT_DISCOVERY)
  assert.equal(searchPicker(m, '   '), null, 'blank: no search')
  const r = searchPicker(m, 'contact')
  assert.deepEqual(r.groups.map((g) => [g.board.name, names(g.stages)]), [['Active Leads', ['Contact Made']], ['On Market', ['No Contact Made', 'Contact Made']]])
  assert.deepEqual(Object.values(r.counts), [1, 2, 0, 0, 0, 0, 0])
  assert.equal(Object.keys(r.counts).length, 7, 'every board has a count')
  // Case, accents and surrounding spaces do not matter; matches include greyed columns (counted, not selectable).
  assert.deepEqual(names(searchPicker(m, '  RESPOND ').groups.flatMap((g) => g.stages)), ['Responding'])
  assert.deepEqual(names(searchPicker(m, 'inspéc').groups.flatMap((g) => g.stages)), ['Contingent (Inspection)'])
  assert.equal(normalizeSearch(' Ça Va '), 'ca va')
  assert.deepEqual(searchPicker(m, 'zzz'), { groups: [], counts: Object.fromEntries(m.boards.map((b) => [b.id, 0])) })
})

test('navigation without search: opens on the lead\'s board with NEXT highlighted; ↑↓ skip greyed columns; ←→ change board', () => {
  const m = buildPicker(BOARDS, AT_DISCOVERY)
  let nav = initialNav(m)
  assert.deepEqual(nav, { boardId: 'b:active_leads', highlightId: 'active_leads:contact_made' })
  nav = stepStage(m, nav, null, -1)
  assert.equal(nav.highlightId, 'active_leads:new_leads', 'Discovery (NOW) is skipped')
  assert.equal(stepStage(m, nav, null, -1).highlightId, 'active_leads:new_leads', 'stops at the top')
  for (let i = 0; i < 10; i++) nav = stepStage(m, nav, null, 1)
  assert.equal(nav.highlightId, 'active_leads:offers_made', 'stops at the last selectable (Pre-dispo is greyed)')
  nav = stepBoard(m, nav, null, 1)
  assert.deepEqual(nav, { boardId: 'b:on_market', highlightId: 'on_market:new_leads' })
  nav = stepBoard(m, stepBoard(m, nav, null, 1), null, 1)
  assert.deepEqual(nav, { boardId: 'b:dead_leads', highlightId: 'dead_leads:sold' })
  nav = stepBoard(m, nav, null, -1)
  assert.equal(nav.boardId, 'b:cold_leads')
  assert.deepEqual(navEntries(m, nav, null).map((s) => s.key), ['unresponsive', 'nurture', 'offer_made_cold'], 'AI ONLY never highlighted')
  for (let i = 0; i < 9; i++) nav = stepBoard(m, nav, null, 1)
  assert.equal(nav.boardId, 'b:closed', 'stops at the last board')
  assert.deepEqual(stepBoard(m, chooseBoard(m, 'b:active_leads'), null, -1).boardId, 'b:active_leads', 'stops at the first board')
  // Back on the lead's board: NEXT again.
  assert.deepEqual(chooseBoard(m, 'b:active_leads'), { boardId: 'b:active_leads', highlightId: 'active_leads:contact_made' })
})

test('navigation with search: first selectable match; ↑↓ across groups; ←→ jump between groups', () => {
  const m = buildPicker(BOARDS, AT_DISCOVERY)
  let s = searchPicker(m, 'contact')
  let nav = navForSearch(m, s, initialNav(m))
  assert.deepEqual(nav, { boardId: 'b:active_leads', highlightId: 'active_leads:contact_made' })
  nav = stepStage(m, nav, s, 1)
  assert.deepEqual(nav, { boardId: 'b:on_market', highlightId: 'on_market:no_contact_made' }, '↓ crosses into the next group')
  nav = stepBoard(m, nav, s, -1)
  assert.equal(nav.highlightId, 'active_leads:contact_made')
  nav = stepBoard(m, nav, s, 1)
  assert.equal(nav.highlightId, 'on_market:no_contact_made')
  // Only greyed matches: nothing to highlight, Enter moves nowhere.
  s = searchPicker(m, 'resurf')
  nav = navForSearch(m, s, nav)
  assert.equal(nav.highlightId, null)
  assert.equal(enterTarget(m, nav), null)
  assert.deepEqual(stepStage(m, nav, s, 1), nav)
  assert.deepEqual(stepBoard(m, nav, s, 1), nav)
  // The current stage matched alone is not a destination either.
  s = searchPicker(m, 'discov')
  assert.equal(navForSearch(m, s, nav).highlightId, null)
  // Clearing the search returns to the opening state.
  assert.deepEqual(navForSearch(m, null, nav), initialNav(m))
})

test('Enter moves only to a highlighted selectable column', () => {
  const m = buildPicker(BOARDS, AT_DISCOVERY)
  assert.equal(enterTarget(m, initialNav(m)).id, 'active_leads:contact_made')
  for (const id of ['active_leads:discovery', 'cold_leads:responding', 'cold_leads:resurfaced', 'active_leads:under_contract_pre_operation', 'nope', null]) {
    assert.equal(enterTarget(m, { boardId: 'b:active_leads', highlightId: id }), null, String(id))
  }
  const target = enterTarget(m, { boardId: 'b:cold_leads', highlightId: 'cold_leads:nurture' })
  assert.deepEqual([target.boardId, target.boardKey, target.key, target.name], ['b:cold_leads', 'cold_leads', 'nurture', 'Nurture'], 'the destination board travels with it')
})

test('lead-page messages: board wording replaced where it would be wrong', () => {
  const refused = (kind, message = 'Board text.') => ({ kind: 'refused', failure: { kind, message, refresh: 'views', disableDragging: false } })
  assert.match(leadMoveMessage(refused('conflict'), 'Nurture'), /^Someone else changed this lead, so it was not moved\. The lead was refreshed/)
  assert.equal(leadMoveMessage(refused('leadGone'), 'Nurture'), 'This lead is no longer available, so it was not moved.')
  assert.match(leadMoveMessage(refused('destinationGone'), 'Nurture'), /stage list was refreshed/)
  assert.match(leadMoveMessage(refused('gateMismatch'), 'Nurture'), /stage list was refreshed/)
  assert.equal(leadMoveMessage({ kind: 'changed', version: 9, stageId: 'x' }, 'Nurture'), 'This lead changed while the move was being processed. The page shows its current state.')
  assert.equal(leadMoveMessage(refused('automationOnly', 'Leads enter Responding through automation only, so the lead was not moved.'), 'Responding'),
    'Leads enter Responding through automation only, so the lead was not moved.')
  assert.equal(leadMoveMessage({ kind: 'moved', version: 4, confirmedBy: 'response' }, 'Nurture'), 'Moved to Nurture')
  assert.equal(leadMoveMessage({ kind: 'moved', version: 4, confirmedBy: 'reconciliation' }, 'Nurture'), 'Moved to Nurture (confirmed after a connection problem)')
  assert.match(leadMoveMessage({ kind: 'unresolved' }, 'Nurture'), /still unknown/)
})
