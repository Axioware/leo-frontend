// D2.2c-4 the Under Contract hand-off: which moves are hand-offs, the hand-off form (built from the
// backend's definition: deal types, variants, amounts, dates, Dispo / TC with their H5 defaults,
// note), its payload and server answers, the board's hand-off column, and the current Deal on the
// Lead Detail page. Fixtures mirror the backend exactly:
//   GET move-forms/      apps/leads/move_forms.py _forms()["under_contract"] (move_form_serializers.py)
//   POST leads/{id}/move apps/leads/move_gates.py (field codes), views.py (409 codes, seat_already_held fields)
//   current_deal         apps/leads/serializers.py CurrentDealSerializer
// Run: npm run test:board   (Node 24 loads the real TypeScript modules by stripping their types)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ApiError } from '../src/services/api/errors.ts'
import {
  appliesNow, blockedFields, blockedMessage, buildForm, changeValue, dialogTitle, fieldLabel, fieldMessage, fieldOf, formFor, HANDOFF_GATE, handoffEntryOf, handoffGateOf,
  isIsoDate, isRequired, isShown, isUsableForm, localErrors, needsOptionReload, normalizeAmount, opensDialog, presetValues, sanitizeValues, withDefaults, withoutRefusedOptions,
} from '../src/lib/move-forms.ts'
import { classifyMoveError, dropDecision, isDraggableFrom, isDropTarget, keepsDialogOpen, runMove } from '../src/lib/board-moves.ts'
import { buildBoardModel } from '../src/lib/board-view.ts'
import { leadMoveMessage } from '../src/lib/stage-picker.ts'
import { calendarDate, currentDealOf, dealRows } from '../src/lib/lead-detail.ts'

const CID = '11111111-1111-4111-8111-111111111111'
const LID = '44444444-4444-4444-8444-444444444444'
const SALES = '0b000000-0000-4000-8000-000000000001'
const MARKET = '0b000000-0000-4000-8000-000000000002'
const OPS_UC = '0b000000-0000-4000-8000-000000000005'
const OPS_CLOSED = '0b000000-0000-4000-8000-000000000007'
const id = (n) => `aaaaaaaa-aaaa-4aaa-8aaa-${String(n).padStart(12, '0')}`
const member = (n) => `cccccccc-cccc-4ccc-8ccc-${String(n).padStart(12, '0')}`

// The ten built-in deal types (backend deal_types.DEFAULTS), in position order. Retail Listing is the
// one listing type (deal_types.LISTING_KEYS); every other type uses the contract fields.
const TYPES = [
  ['novation', 'Novation'], ['cash', 'Cash'], ['creative', 'Creative'], ['wholetail', 'Wholetail'], ['fix_and_flip', 'Fix and Flip'],
  ['buy_and_hold', 'Buy and Hold'], ['jv', 'JV'], ['retail_listing', 'Retail Listing'], ['cash_mls', 'Cash MLS'], ['pending_on_hold_future', 'Pending / On Hold / Future'],
]
const dealType = ([key, label], i) => ({
  id: id(100 + i), key, label, parent_id: null, requires_note: false, requires_reason: false,
  position: i, contract_fields: key !== 'retail_listing', listing_fields: key === 'retail_listing',
})
const DEAL_TYPES = TYPES.map(dealType)
const typeId = (key) => DEAL_TYPES.find((t) => t.key === key).id
const person = (n, label) => ({ id: member(n), key: member(n), label, parent_id: null, requires_note: false, requires_reason: false })
const ANA = person(1, 'Ana Dispo')
const BEN = person(2, 'Ben Both') // holds both job roles: offered for Dispo and TC
const CAL = person(3, 'Cal TC')

const when = (flag) => ({ field: 'deal_type', option_flag: flag })
const f = (name, type, required, over = {}) => ({
  name, type, required, required_when: null, otherwise_required: null, depends_on: null, options: null, applies_when: null, default: null, ...over,
})
/** The Under Contract form exactly as move_forms._forms() builds it. */
const handoffForm = ({ types = DEAL_TYPES, dispo = [ANA, BEN], tc = [BEN, CAL], dispoDefault = null, tcDefault = null } = {}) => ({
  fields: [
    f('deal_type', 'choice', 'yes', { options: types }),
    f('contract_price', 'decimal', 'yes', { applies_when: when('contract_fields') }),
    f('listed_at', 'decimal', 'yes', { applies_when: when('listing_fields') }),
    f('projected_fee', 'decimal', 'yes'),
    f('scheduled_closing_date', 'date', 'no'),
    f('contract_sent_on', 'date', 'no', { applies_when: when('contract_fields') }),
    f('listing_agreement_sent_on', 'date', 'no', { applies_when: when('listing_fields') }),
    f('dispo', 'member', 'conditional', { options: dispo, required_when: when('contract_fields'), otherwise_required: 'no', default: dispoDefault }),
    f('tc', 'member', 'yes', { options: tc, default: tcDefault }),
    f('note', 'text', 'no'),
  ],
})
const defs = (form = handoffForm(), supported = true) => ({
  gates: [
    { key: 'under_contract', supported, refusal_code: supported ? null : 'move_form_unavailable', form },
    { key: 'cold', supported: true, refusal_code: null, form: { fields: [f('reason', 'choice', 'yes', { options: [] })] } },
  ],
})
const shownNames = (form, values) => form.fields.filter((x) => isShown(form, x, values)).map((x) => x.name)
const requiredNames = (form, values) => form.fields.filter((x) => isRequired(form, x, values)).map((x) => x.name)

// --- which moves are hand-offs ------------------------------------------------------------------

test('handoffGateOf: Sales -> the Under Contract board is the hand-off; Operations -> Under Contract and stage moves are ordinary', () => {
  const uc = { boardId: OPS_UC, boardKey: 'under_contract' }
  assert.equal(handoffGateOf({ boardId: SALES, boardKind: 'sales' }, uc), HANDOFF_GATE, 'Active Leads -> Under Contract')
  assert.equal(handoffGateOf({ boardId: MARKET, boardKind: 'sales' }, uc), HANDOFF_GATE, 'any Sales board (On Market)')
  assert.equal(handoffGateOf({ boardId: OPS_CLOSED, boardKind: 'operations' }, uc), null, 'Operations -> Under Contract: ordinary')
  assert.equal(handoffGateOf({ boardId: OPS_UC, boardKind: 'operations' }, uc), null, 'a stage move inside Under Contract: ordinary')
  assert.equal(handoffGateOf({ boardId: OPS_UC, boardKind: 'operations' }, { boardId: OPS_CLOSED, boardKey: 'closed' }), null, 'Operations stage to stage')
  assert.equal(handoffGateOf({ boardId: SALES, boardKind: 'sales' }, { boardId: OPS_CLOSED, boardKey: 'closed' }), null, 'Sales -> another Operations board: not this gate')
  assert.equal(handoffGateOf({ boardId: SALES, boardKind: 'sales' }, { boardId: SALES, boardKey: 'active_leads' }), null, 'same board')
  // Decided by the destination BOARD's key, never by a stage key: the Sales "Under Contract, Pre
  // Operation" stage (key under_contract_pre_operation) and a Sales stage keyed "under_contract" are not hand-offs.
  assert.equal(handoffGateOf({ boardId: SALES, boardKind: 'sales' }, { boardId: SALES, boardKey: 'active_leads' }), null)
  assert.equal(handoffGateOf({ boardId: MARKET, boardKind: 'sales' }, { boardId: SALES, boardKey: 'active_leads' }), null, 'Sales -> Sales')
  assert.equal(handoffGateOf({ boardId: SALES, boardKind: null }, uc), null, 'unknown origin kind: not assumed')
  assert.equal(handoffGateOf({ boardId: '', boardKind: 'sales' }, uc), null)
})

test('handoffEntryOf: the source board\'s first stage in the backend\'s order (position, then name)', () => {
  const boards = [
    { id: OPS_UC, stages: [{ id: 'esc', key: 'in_escrow', name: 'In Escrow', position: 7 }, { id: 'b', key: 'b', name: 'B', position: 0 }, { id: 'a', key: 'a', name: 'A', position: 0 }] },
    { id: SALES, stages: [{ id: 'new', key: 'new_leads', name: 'New Leads', position: 0 }] },
  ]
  assert.deepEqual(handoffEntryOf(boards, OPS_UC), { boardId: OPS_UC, stageId: 'a', key: 'a', name: 'A' })
  assert.equal(handoffEntryOf(boards, 'missing'), null)
  assert.equal(handoffEntryOf([{ id: OPS_UC, stages: [] }], OPS_UC), null)
  assert.equal(handoffEntryOf(null, OPS_UC), null)
  assert.equal(handoffEntryOf(boards, null), null)
})

// --- the dialog's definition --------------------------------------------------------------------

test('the hand-off form is usable, has a dialog titled "Move to Under Contract", and only while the server supports it', () => {
  assert.ok(isUsableForm(handoffForm()))
  const d = defs()
  assert.equal(formFor(d, 'under_contract'), d.gates[0].form)
  assert.equal(formFor(defs(handoffForm(), false), 'under_contract'), null, 'unsupported: no form')
  assert.equal(opensDialog({ key: 'under_contract', supported: true }), true)
  assert.equal(dialogTitle('under_contract', 'In Escrow'), 'Move to Under Contract', 'whatever Under Contract stage it lands on')
  assert.equal(isUsableForm({ fields: [f('x', 'mystery', 'no')] }), false, 'an unknown field type is not drawn')
  assert.equal(isUsableForm({ fields: [f('x', 'decimal', 'no', { applies_when: 'deal_type' })] }), false, 'a malformed condition is not drawn')
})

test('all ten deal types are offered, from the definition, in its order; disabled ones the server leaves out are not', () => {
  const form = handoffForm()
  assert.deepEqual(fieldOf(form, 'deal_type').options.map((o) => o.label), TYPES.map(([, label]) => label))
  const fewer = handoffForm({ types: DEAL_TYPES.filter((t) => t.key !== 'jv') })
  assert.deepEqual(fieldOf(fewer, 'deal_type').options.map((o) => o.key).includes('jv'), false)
})

test('nothing chosen: deal type, projected fee and TC are required; the variant fields wait for a deal type', () => {
  const form = handoffForm()
  const values = presetValues('under_contract', form, 'under_contract')
  assert.deepEqual(shownNames(form, values), ['deal_type', 'projected_fee', 'scheduled_closing_date', 'dispo', 'tc', 'note'])
  assert.deepEqual(requiredNames(form, values), ['deal_type', 'projected_fee', 'tc'])
  assert.deepEqual(localErrors(form, values), { deal_type: 'required', projected_fee: 'required', tc: 'required' })
})

test('every contract deal type: contract price and Dispo required, contract sent on offered; Retail Listing: listed at instead, Dispo optional', () => {
  const form = handoffForm()
  for (const [key] of TYPES) {
    const values = changeValue(form, presetValues('under_contract', form, null), 'deal_type', typeId(key))
    const errors = localErrors(form, values)
    if (key === 'retail_listing') {
      assert.deepEqual(shownNames(form, values), ['deal_type', 'listed_at', 'projected_fee', 'scheduled_closing_date', 'listing_agreement_sent_on', 'dispo', 'tc', 'note'], key)
      assert.deepEqual(errors, { listed_at: 'required', projected_fee: 'required', tc: 'required' }, `${key}: Dispo optional`)
    } else {
      assert.deepEqual(shownNames(form, values), ['deal_type', 'contract_price', 'projected_fee', 'scheduled_closing_date', 'contract_sent_on', 'dispo', 'tc', 'note'], key)
      assert.deepEqual(errors, { contract_price: 'required', projected_fee: 'required', dispo: 'required', tc: 'required' }, key)
    }
  }
})

test('the payload: exactly the chosen variant\'s fields; amounts as decimal strings; optional dates and note omitted when empty', () => {
  const form = handoffForm()
  let v = presetValues('under_contract', form, null)
  v = changeValue(form, v, 'deal_type', typeId('cash'))
  v = changeValue(form, v, 'contract_price', '$185,000')
  v = changeValue(form, v, 'projected_fee', '12500.5')
  v = changeValue(form, v, 'dispo', ANA.id)
  v = changeValue(form, v, 'tc', CAL.id)
  assert.deepEqual(localErrors(form, v), {})
  assert.deepEqual(buildForm('under_contract', form, v), { gate: 'under_contract', deal_type: typeId('cash'), contract_price: '185000', projected_fee: '12500.5', dispo: ANA.id, tc: CAL.id })

  v = changeValue(form, v, 'scheduled_closing_date', '2027-02-15')
  v = changeValue(form, v, 'contract_sent_on', '2027-01-04')
  v = changeValue(form, v, 'note', '  Seller wants a quick close.  ')
  assert.deepEqual(buildForm('under_contract', form, v), {
    gate: 'under_contract', deal_type: typeId('cash'), contract_price: '185000', projected_fee: '12500.5',
    scheduled_closing_date: '2027-02-15', contract_sent_on: '2027-01-04', dispo: ANA.id, tc: CAL.id, note: 'Seller wants a quick close.',
  })

  // Switching to Retail Listing: the contract fields are kept in the form but never sent (not_allowed).
  let r = changeValue(form, v, 'deal_type', typeId('retail_listing'))
  assert.equal(appliesNow(form, fieldOf(form, 'contract_price'), r), false)
  assert.deepEqual(localErrors(form, r), { listed_at: 'required' })
  r = changeValue(form, r, 'listed_at', '249900')
  r = changeValue(form, r, 'dispo', '')
  assert.deepEqual(buildForm('under_contract', form, r), {
    gate: 'under_contract', deal_type: typeId('retail_listing'), listed_at: '249900', projected_fee: '12500.5',
    scheduled_closing_date: '2027-02-15', tc: CAL.id, note: 'Seller wants a quick close.',
  }, 'no contract_price / contract_sent_on, no dispo')
  r = changeValue(form, r, 'listing_agreement_sent_on', '2027-01-06')
  assert.equal(buildForm('under_contract', form, r).listing_agreement_sent_on, '2027-01-06')
  // ...and switching back restores what was typed.
  const back = changeValue(form, r, 'deal_type', typeId('cash'))
  assert.equal(buildForm('under_contract', form, back).contract_price, '185000')
  assert.equal(buildForm('under_contract', form, back).listed_at, undefined)
})

test('a Retail Listing may still name a Dispo; one member may be both Dispo and TC when offered for both', () => {
  const form = handoffForm()
  let v = changeValue(form, presetValues('under_contract', form, null), 'deal_type', typeId('retail_listing'))
  v = { ...v, listed_at: '1', projected_fee: '1', dispo: BEN.id, tc: BEN.id }
  assert.deepEqual(localErrors(form, v), {})
  const sent = buildForm('under_contract', form, v)
  assert.equal(sent.dispo, BEN.id)
  assert.equal(sent.tc, BEN.id)
})

test('amounts and dates: what the backend reads, nothing else', () => {
  for (const [typed, sent] of [['185000', '185000'], ['185,000.10', '185000.10'], ['$ 1,500', '1500'], ['0', '0'], ['.5', '0.5'], [' 42.00 ', '42.00'], ['999999999999.99', '999999999999.99']]) {
    assert.equal(normalizeAmount(typed), sent, typed)
  }
  for (const bad of ['-1', '1.234', 'abc', '1e5', '', '1,2,3.4.5', '1000000000000']) assert.equal(normalizeAmount(bad), null, bad)
  for (const ok of ['2027-02-15', '2028-02-29']) assert.ok(isIsoDate(ok), ok)
  for (const bad of ['2027-02-30', '2027-13-01', '02/15/2027', '2027-2-5', '']) assert.equal(isIsoDate(bad), false, bad)

  const form = handoffForm()
  let v = changeValue(form, presetValues('under_contract', form, null), 'deal_type', typeId('novation'))
  v = { ...v, contract_price: '-5', projected_fee: '1.999', dispo: ANA.id, tc: CAL.id, scheduled_closing_date: '2027-02-30' }
  assert.deepEqual(localErrors(form, v), { contract_price: 'invalid', projected_fee: 'invalid', scheduled_closing_date: 'invalid' })
  assert.equal(fieldMessage(fieldOf(form, 'projected_fee'), 'invalid'), 'Enter an amount of 0 or more, with at most 2 decimal places.')
  assert.equal(fieldMessage(fieldOf(form, 'scheduled_closing_date'), 'invalid'), 'Enter a valid date.')
})

// --- Dispo and TC defaults (H5) and eligibility ---------------------------------------------------

test('valid defaults are preselected; null, absent, ineligible or malformed defaults leave the field empty', () => {
  const both = handoffForm({ dispoDefault: ANA.id, tcDefault: CAL.id })
  assert.deepEqual([presetValues('under_contract', both, null).dispo, presetValues('under_contract', both, null).tc], [ANA.id, CAL.id])
  const none = handoffForm()
  assert.deepEqual([presetValues('under_contract', none, null).dispo, presetValues('under_contract', none, null).tc], ['', ''])
  const absent = handoffForm()
  for (const x of absent.fields) delete x.default // a backend older than H5
  assert.equal(presetValues('under_contract', absent, null).tc, '')
  // A default the field does not offer (the member lost the role or went Read Only meanwhile) is never chosen.
  const stale = handoffForm({ dispoDefault: CAL.id, tcDefault: member(99) })
  assert.deepEqual([presetValues('under_contract', stale, null).dispo, presetValues('under_contract', stale, null).tc], ['', ''])
  assert.equal(withDefaults(handoffForm({ tcDefault: 42 }), { tc: '' }).tc, '', 'not a string')
  assert.equal(withDefaults({ fields: [f('deal_type', 'choice', 'yes', { options: DEAL_TYPES, default: DEAL_TYPES[0].id })] }, { deal_type: '' }).deal_type, '', 'only member fields')
})

test('a preselected default can be changed or cleared, and stays across deal-type changes', () => {
  const form = handoffForm({ dispoDefault: ANA.id, tcDefault: CAL.id })
  let v = presetValues('under_contract', form, null)
  v = changeValue(form, v, 'deal_type', typeId('cash'))
  assert.deepEqual([v.dispo, v.tc], [ANA.id, CAL.id])
  v = changeValue(form, v, 'tc', BEN.id)
  assert.equal(v.tc, BEN.id)
  v = changeValue(form, v, 'deal_type', typeId('retail_listing'))
  assert.equal(v.dispo, ANA.id, 'kept: Retail Listing may still send it')
  v = changeValue(form, v, 'dispo', '')
  assert.equal(buildForm('under_contract', form, { ...v, listed_at: '1', projected_fee: '1' }).dispo, undefined)
})

test('only eligible members are offered; a member no longer offered is cleared before sending; no eligible TC blocks the move', () => {
  const form = handoffForm()
  const v = { ...presetValues('under_contract', form, null), deal_type: typeId('cash'), dispo: CAL.id, tc: member(77) }
  const clean = sanitizeValues(form, v)
  assert.deepEqual([clean.dispo, clean.tc], ['', ''], 'Cal is not offered for Dispo; an unknown member never sent')
  const noTc = handoffForm({ tc: [] })
  const values = presetValues('under_contract', noTc, null)
  assert.deepEqual(blockedFields(noTc, values).map((x) => x.name), ['tc'])
  assert.equal(blockedMessage(blockedFields(noTc, values)), "No TC choices are available right now, so this move can't be completed.")
  assert.equal(isShown(noTc, fieldOf(noTc, 'tc'), values), false)
  // No eligible Dispo: blocks a contract type, not Retail Listing (Dispo optional there).
  const noDispo = handoffForm({ dispo: [] })
  assert.deepEqual(blockedFields(noDispo, changeValue(noDispo, presetValues('under_contract', noDispo, null), 'deal_type', typeId('cash'))).map((x) => x.name), ['dispo'])
  assert.deepEqual(blockedFields(noDispo, changeValue(noDispo, presetValues('under_contract', noDispo, null), 'deal_type', typeId('retail_listing'))), [])
})

test('labels and messages: researched wording for the variants, "Dispo" and "TC" for the seats', () => {
  assert.deepEqual(['deal_type', 'contract_price', 'listed_at', 'projected_fee', 'scheduled_closing_date', 'contract_sent_on', 'listing_agreement_sent_on', 'dispo', 'tc', 'note'].map(fieldLabel), [
    'Deal type', 'Contract price', 'Listed at', 'Projected fee', 'Scheduled closing date', 'Contract sent on', 'Listing agreement sent on', 'Dispo', 'TC', 'Note',
  ])
  const form = handoffForm()
  assert.equal(fieldMessage(fieldOf(form, 'deal_type'), 'required'), 'Choose a deal type.')
  assert.equal(fieldMessage(fieldOf(form, 'tc'), 'required'), 'Choose the TC.')
  assert.equal(fieldMessage(fieldOf(form, 'listed_at'), 'required'), 'Listed at is required.')
  assert.equal(fieldMessage(fieldOf(form, 'dispo'), 'seat_holder_read_only'), "That member is Read Only and can't be the Dispo. Choose another.")
  assert.equal(fieldMessage(fieldOf(form, 'tc'), 'seat_holder_ineligible'), 'That member no longer has the job role to be the TC. Choose another.')
  assert.equal(fieldMessage(fieldOf(form, 'tc'), 'seat_holder_not_found'), 'That member is no longer an active member of this workspace. Choose another.')
  assert.equal(fieldMessage(fieldOf(form, 'tc'), 'seat_already_held'), 'This lead already has a different TC. Choose its current TC, or cancel.')
  assert.equal(fieldMessage(fieldOf(form, 'contract_price'), 'not_allowed'), 'No contract price applies here. Clear it and try again.')
})

// --- server answers -------------------------------------------------------------------------------

const err = (status, code, detail = 'Server says.', extra = {}) => new ApiError(detail, status, { code, ...extra })

test('move_form_invalid with seat codes: kept open, the refused member cleared, the members read again; other values kept', () => {
  const failure = classifyMoveError(err(400, 'move_form_invalid', 'Some form fields are not valid.', {
    fields: { dispo: [{ code: 'seat_holder_read_only' }], tc: [{ code: 'seat_holder_not_found' }], projected_fee: [{ code: 'invalid' }] },
  }))
  assert.equal(failure.kind, 'formInvalid')
  assert.ok(keepsDialogOpen(failure))
  assert.deepEqual(failure.fields, { dispo: 'seat_holder_read_only', tc: 'seat_holder_not_found', projected_fee: 'invalid' })
  assert.ok(needsOptionReload(failure.fields))
  const form = handoffForm()
  const v = { ...presetValues('under_contract', form, null), deal_type: typeId('cash'), contract_price: '1', projected_fee: 'x', dispo: ANA.id, tc: CAL.id, note: 'kept' }
  const after = withoutRefusedOptions(form, v, failure.fields)
  assert.deepEqual([after.dispo, after.tc], ['', ''])
  assert.deepEqual([after.deal_type, after.contract_price, after.projected_fee, after.note], [typeId('cash'), '1', 'x', 'kept'], 'everything else the user typed stays')
  const ineligible = classifyMoveError(err(400, 'move_form_invalid', 'x', { fields: { tc: [{ code: 'seat_holder_ineligible' }] } }))
  assert.deepEqual(ineligible.fields, { tc: 'seat_holder_ineligible' })
})

test('409 seat_already_held: a definite refusal shown on the seat fields, the dialog stays open', () => {
  const failure = classifyMoveError(err(409, 'seat_already_held', 'A chosen seat already has a different holder.', { fields: { tc: [{ code: 'seat_already_held' }] } }))
  assert.deepEqual([failure.kind, failure.refresh, failure.message], ['seatHeld', 'none', 'A chosen seat already has a different holder.'])
  assert.deepEqual(failure.fields, { tc: 'seat_already_held' })
  assert.ok(keepsDialogOpen(failure))
  assert.equal(needsOptionReload(failure.fields), false, 'the member is still eligible: kept chosen')
})

test('409 deal_already_open / recontract_not_supported: reported, the dialog closes, the board and lead are read again', () => {
  for (const code of ['deal_already_open', 'recontract_not_supported']) {
    const failure = classifyMoveError(err(409, code))
    assert.equal(failure.kind, 'handoffRefused', code)
    assert.equal(failure.refresh, 'views', code)
    assert.equal(keepsDialogOpen(failure), false, code)
    assert.match(failure.message, /The board was refreshed\.$/)
    assert.match(leadMoveMessage({ kind: 'refused', failure }, 'Under Contract'), /The lead was refreshed\.$/, 'the lead page says the lead')
  }
  assert.equal(classifyMoveError(err(409, 'deal_already_open')).message, 'This lead already has an open deal, so it was not handed off again. The board was refreshed.')
})

test('the other answers keep their established handling: stale version, request id conflict, a form the server does not need', () => {
  assert.equal(classifyMoveError(err(409, 'version_conflict')).kind, 'conflict', 'the backend\'s stale-version code')
  const rid = classifyMoveError(err(409, 'request_id_conflict'))
  assert.equal(rid.kind, 'requestConflict')
  assert.ok(keepsDialogOpen(rid), 'kept open; the next submission gets a fresh id (afterSubmission)')
  assert.equal(classifyMoveError(err(409, 'gate_mismatch', 'This move needs no form.')).kind, 'gateMismatch', 'an Operations move sent with a form')
  assert.equal(classifyMoveError(err(409, 'move_form_required', 'x', { gate: { key: 'under_contract', supported: true, requires: [] } })).kind, 'formRequired')
})

// --- the POST: one, with the form, the version and the request id ---------------------------------

const S_SALES = '33333333-3333-4333-8333-000000000001'
const S_UC = '33333333-3333-4333-8333-000000000050'
const REQ = 'bbbbbbbb-bbbb-4bbb-8bbb-000000000001'
const FORM = { gate: 'under_contract', deal_type: typeId('cash'), contract_price: '185000', projected_fee: '12500', dispo: ANA.id, tc: CAL.id }
const handoffAttempt = { companyId: CID, leadId: LID, boardId: OPS_UC, fromStageId: S_SALES, toStageId: S_UC, expectedVersion: 3, form: FORM, requestId: REQ }
const leadAt = (stage, version, board = { id: OPS_UC, key: 'under_contract', name: 'Under Contract' }) => ({ id: LID, number: 1042, board, stage, version })
const UC = { id: S_UC, key: 'under_contract', name: 'Under Contract' }
const SALES_STAGE = { id: S_SALES, key: 'new_leads', name: 'New Leads' }

function harness({ post, gets = [] }) {
  const posts = []
  const reads = []
  const log = []
  let i = 0
  const fx = {
    post: async (path, body) => { posts.push({ path, body }); return post(path, body) },
    get: async (path) => { reads.push(path); const a = gets[Math.min(i++, gets.length - 1)]; if (a instanceof Error) throw a; return a },
    confirmed: (version, stageId) => log.push(`confirmed:${version}@${stageId}`),
    rolledBack: () => log.push('rolledBack'),
    unresolved: () => log.push('unresolved'),
    refreshViews: () => log.push('refreshViews'),
    refreshBoards: () => log.push('refreshBoards'),
    sleep: async () => log.push('sleep'),
  }
  return { fx, posts, reads, log }
}

test('runMove: the hand-off POST carries the Operations board and stage, the expected version, the form and the request id', async () => {
  const h = harness({ post: async () => leadAt(UC, 4) })
  const outcome = await runMove(handoffAttempt, h.fx)
  assert.deepEqual(h.posts, [{
    path: `/companies/${CID}/leads/${LID}/move/`,
    body: { expected_version: 3, board: OPS_UC, stage: S_UC, form: FORM, request_id: REQ },
  }])
  assert.deepEqual(outcome, { kind: 'moved', version: 4, confirmedBy: 'response' })
  assert.deepEqual(h.log, [`confirmed:4@${S_UC}`, 'refreshViews'])
})

test('runMove: an uncertain hand-off is reconciled by reading the lead, never by posting again', async () => {
  const cases = [
    ['handed off', [leadAt(UC, 4)], { kind: 'moved', version: 4, confirmedBy: 'reconciliation' }],
    ['still on Sales twice: unresolved, locked', [leadAt(SALES_STAGE, 3, { id: SALES, key: 'active_leads', name: 'Active Leads' })], { kind: 'unresolved' }],
    ['changed by someone else', [leadAt(SALES_STAGE, 5, { id: SALES, key: 'active_leads', name: 'Active Leads' })], { kind: 'changed', version: 5, stageId: S_SALES }],
    ['unreadable', [new ApiError("Can't reach the server.", 0)], { kind: 'unresolved' }],
  ]
  for (const [name, gets, expected] of cases) {
    const h = harness({ post: async () => { throw new ApiError("Can't reach the server.", 0) }, gets })
    assert.deepEqual(await runMove(handoffAttempt, h.fx), expected, name)
    assert.equal(h.posts.length, 1, `${name}: exactly one POST`)
    assert.ok(h.reads.every((p) => p === `/companies/${CID}/leads/${LID}/`), `${name}: only the lead is read`)
  }
})

test('runMove: a refused hand-off rolls back and asks for what the refusal says', async () => {
  const cases = [
    [err(400, 'move_form_invalid', 'x', { fields: { tc: [{ code: 'seat_holder_ineligible' }] } }), ['rolledBack']],
    [err(409, 'seat_already_held', 'x', { fields: { dispo: [{ code: 'seat_already_held' }] } }), ['rolledBack']],
    [err(409, 'deal_already_open'), ['rolledBack', 'refreshViews']],
    [err(409, 'version_conflict'), ['rolledBack', 'refreshViews']],
  ]
  for (const [error, expectedLog] of cases) {
    const h = harness({ post: async () => { throw error } })
    const outcome = await runMove(handoffAttempt, h.fx)
    assert.equal(outcome.kind, 'refused', error.code)
    assert.deepEqual(h.log, expectedLog, error.code)
    assert.equal(h.posts.length, 1)
    assert.equal(h.reads.length, 0, `${error.code}: a definite refusal is not reconciled`)
  }
})

// --- the Sales board's hand-off column -------------------------------------------------------------

const ref = (bid, key, name, kind, position) => ({ id: bid, key, name, kind, position })
const VIEW = {
  board: ref(SALES, 'active_leads', 'Active Leads', 'sales', 0), page_size: 50, sort: { active: 'newest', options: [{ key: 'newest', label: 'Newest first' }] },
  header_total: 2, tabs: [{ ...ref(SALES, 'active_leads', 'Active Leads', 'sales', 0), count: 1 }],
  columns: [{ id: S_SALES, key: 'new_leads', name: 'New Leads', color: '', position: 0, count: 1, cards: [], next_cursor: null, move_gate: null, entry_gate: null }],
  handoff: { id: 'handoff', name: 'Under Contract', source_board: ref(OPS_UC, 'under_contract', 'Under Contract', 'operations', 4), count: 1, cards: [], next_cursor: null, entry_gate: { key: 'under_contract', supported: true } },
  financials: { supported: false },
}
const handoffColumn = (view) => buildBoardModel(view).columns.find((c) => c.kind === 'handoff')

test('the hand-off column accepts a drop only with the server\'s supported Under Contract entry gate, on a Sales board', () => {
  const col = handoffColumn(VIEW)
  assert.deepEqual([col.acceptsHandoff, col.sourceBoardId, col.entryGate], [true, OPS_UC, { key: 'under_contract', supported: true }])
  assert.equal(col.moveGate, null, 'not a stage of this board')
  assert.equal(handoffColumn({ ...VIEW, handoff: { ...VIEW.handoff, entry_gate: { key: 'under_contract', supported: false } } }).acceptsHandoff, false, 'unsupported')
  assert.equal(handoffColumn({ ...VIEW, handoff: { ...VIEW.handoff, entry_gate: null } }).acceptsHandoff, false, 'no hint')
  const old = { ...VIEW, handoff: { ...VIEW.handoff } }
  delete old.handoff.entry_gate
  assert.equal(handoffColumn(old).acceptsHandoff, false, 'a backend older than D2.2c-1')
  assert.equal(handoffColumn({ ...VIEW, handoff: { ...VIEW.handoff, entry_gate: { key: 'cancelled', supported: true } } }).acceptsHandoff, false, 'another gate')
  assert.equal(handoffColumn({ ...VIEW, board: ref(OPS_CLOSED, 'closed', 'Closed', 'operations', 6) }).acceptsHandoff, false, 'never from an Operations board')
  for (const c of buildBoardModel(VIEW).columns.filter((x) => x.kind === 'stage')) assert.deepEqual([c.acceptsHandoff, c.sourceBoardId, c.entryGate], [false, null, null])
})

test('dropDecision: a stage card onto an accepting hand-off column is a move; its cards are never dragged; no hand-off without acceptance', () => {
  const col = handoffColumn(VIEW)
  const stage = { id: S_SALES, kind: 'stage' }
  assert.equal(isDropTarget(col), true)
  assert.deepEqual(dropDecision(stage, col), { ok: true, stageId: 'handoff' })
  assert.equal(isDraggableFrom(col), false)
  assert.deepEqual(dropDecision(col, stage), { ok: false, reason: 'fromHandoff' })
  assert.deepEqual(dropDecision(stage, { ...col, acceptsHandoff: false }), { ok: false, reason: 'handoff' })
  assert.deepEqual(dropDecision(stage, { id: 'handoff', kind: 'handoff' }), { ok: false, reason: 'handoff' }, 'no flag: as before')
})

// --- the current Deal on the Lead Detail page ------------------------------------------------------

const DEAL = {
  id: id(900), deal_type: { id: typeId('cash'), key: 'cash', label: 'Cash' }, status: 'open',
  contract_price: '185000.00', listed_at: null, projected_fee: '12500.00', scheduled_closing_date: '2027-02-15',
  contract_sent_on: '2027-01-04', listing_agreement_sent_on: null, opened_at: '2027-01-05T15:30:00Z',
}
const rowsOf = (deal) => dealRows(deal).map((r) => [r.label, r.value])

test('the current Deal: the server\'s type label, status and figures; nulls stay null', () => {
  assert.equal(currentDealOf({ current_deal: DEAL }), DEAL)
  assert.deepEqual(rowsOf(DEAL), [
    ['Deal type', 'Cash'], ['Status', 'Open'], ['Contract price', '185000.00'], ['Projected fee', '12500.00'],
    ['Scheduled closing date', '2027-02-15'], ['Contract sent on', '2027-01-04'], ['Opened', '2027-01-05T15:30:00Z'],
  ])
  const sparse = { ...DEAL, scheduled_closing_date: null, contract_sent_on: null }
  assert.deepEqual(rowsOf(sparse).filter(([, v]) => v === null).map(([l]) => l), ['Scheduled closing date', 'Contract sent on'])
  const renamed = { ...DEAL, deal_type: { ...DEAL.deal_type, label: 'All Cash' } }
  assert.equal(rowsOf(renamed)[0][1], 'All Cash', 'the company\'s label, never a built-in name')
})

test('Retail Listing shows Listed at and Listing agreement sent on instead of the contract fields', () => {
  const listing = { ...DEAL, deal_type: { id: typeId('retail_listing'), key: 'retail_listing', label: 'Retail Listing' }, contract_price: null, listed_at: '249900.00', contract_sent_on: null, listing_agreement_sent_on: '2027-01-06' }
  assert.deepEqual(rowsOf(listing), [
    ['Deal type', 'Retail Listing'], ['Status', 'Open'], ['Listed at', '249900.00'], ['Projected fee', '12500.00'],
    ['Scheduled closing date', '2027-02-15'], ['Listing agreement sent on', '2027-01-06'], ['Opened', '2027-01-05T15:30:00Z'],
  ])
})

test('no current Deal: null, absent (an older backend), an unknown status or malformed are never shown', () => {
  assert.equal(currentDealOf({ current_deal: null }), null)
  assert.equal(currentDealOf({}), null)
  assert.equal(currentDealOf({ current_deal: { ...DEAL, status: 'archived' } }), null)
  assert.equal(currentDealOf({ current_deal: { status: 'open' } }), null)
  assert.equal(currentDealOf({ current_deal: 'open' }), null)
})

test('D2.3b-1: a cancelled or closed Deal stays the current Deal (the backend sends the latest when none is open)', () => {
  const cancelled = { ...DEAL, status: 'cancelled' }
  const closed = { ...DEAL, status: 'closed' }
  assert.equal(currentDealOf({ current_deal: cancelled }), cancelled)
  assert.equal(currentDealOf({ current_deal: closed }), closed)
  assert.equal(rowsOf(cancelled)[1][1], 'Cancelled')
  assert.equal(rowsOf(closed)[1][1], 'Closed')
})

test('calendar dates are read as written (no time-zone shift); malformed money is not shown', () => {
  assert.equal(calendarDate('2027-01-01'), 'Jan 1, 2027')
  assert.equal(calendarDate('2027-12-31'), 'Dec 31, 2027')
  for (const bad of [null, undefined, '', '2027-13-01', '01/01/2027', '2027-01-01T00:00:00Z']) assert.equal(calendarDate(bad), null, String(bad))
  assert.equal(dealRows({ ...DEAL, projected_fee: 'lots' }).find((r) => r.field === 'projected_fee').value, null)
})
