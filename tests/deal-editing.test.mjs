// D2.3b-1: Deal editing on the API Lead Detail page: API paths, the Acquisitions and Dispositions
// bodies (only what changed, the right versions), Offer % stored as entered, the price variant,
// deal-type choices, and how failures are reported.
// Run: npm run test:board   (Node 24 loads the real TypeScript modules by stripping their types)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ApiError } from '../src/services/api/errors.ts'
import { acquisitionsPath, dealPath, updateAcquisitions, updateDeal } from '../src/services/api/dealEditing.ts'
import {
  ACQUISITION_FIELDS, DISPOSITION_FIELDS, acquisitionsBody, acquisitionsDraftOf, classifyDealEditFailure, dealEditable, dealTypeChoices, decimalDraft,
  dispositionsBody, dispositionsDraftOf, parseDate, parseMoney, parseOfferPct, percentText,
  EDIT_CONFLICT_MESSAGE, acquisitionsBaselineOf, acquisitionsChangedSince, dispositionsBaselineOf, dispositionsChangedSince,
} from '../src/lib/deal-editing.ts'

const CID = '11111111-1111-4111-8111-111111111111'
const LID = '44444444-4444-4444-8444-444444444444'
const DID = '55555555-5555-4555-8555-555555555555'
const CASH = { id: 't-cash', key: 'cash', label: 'Cash' }
const NOVATION = { id: 't-nov', key: 'novation', label: 'Novation' }
const LISTING = { id: 't-list', key: 'retail_listing', label: 'Retail Listing' }

const deal = (over = {}) => ({
  id: DID, deal_type: CASH, status: 'open', contract_price: '185000.00', listed_at: null, projected_fee: '12500.00', scheduled_closing_date: '2027-02-15',
  contract_sent_on: '2027-01-04', listing_agreement_sent_on: null, opened_at: '2027-01-05T15:30:00Z', buyer_price: null, revenue: null,
  under_contract_on: '2027-01-05', cancelled_at: null, closed_at: null, version: 3, under_mao: '-25000.00', expenses: [], expenses_total: '0.00', profit: null, ...over,
})
const lead = (over = {}) => ({
  id: LID, version: 7, asking_price: '175000.00', last_offer: '140000.00', arv: '250000.00', cash_mao: '160000.00', rehab_estimate: '30000.00',
  novation_mao: null, list_price: null, offer_pct: '64.000', current_deal: deal(), ...over,
})
const choices = [
  { id: CASH.id, key: 'cash', label: 'Cash', listing: false },
  { id: NOVATION.id, key: 'novation', label: 'Novation', listing: false },
  { id: LISTING.id, key: 'retail_listing', label: 'Retail Listing', listing: true },
]

test('paths and requests: PATCH .../acquisitions/ and .../deals/{deal}/ through the given request function, ids encoded', async () => {
  assert.equal(acquisitionsPath(CID, LID), `/companies/${CID}/leads/${LID}/acquisitions/`)
  assert.equal(dealPath(CID, LID, 'a/b'), `/companies/${CID}/leads/${LID}/deals/a%2Fb/`)
  const calls = []
  const patch = async (...args) => { calls.push(args); return { id: LID } }
  await updateAcquisitions(patch, CID, LID, { expected_version: 7, arv: '1.00' })
  await updateDeal(patch, CID, LID, DID, { expected_version: 3, revenue: null })
  assert.deepEqual(calls, [
    [`/companies/${CID}/leads/${LID}/acquisitions/`, { expected_version: 7, arv: '1.00' }],
    [`/companies/${CID}/leads/${LID}/deals/${DID}/`, { expected_version: 3, revenue: null }],
  ])
})

test('the 12 Acquisitions fields in LEO order; Dispositions are Buyer price and Revenue; no calculated field is editable', () => {
  assert.deepEqual(ACQUISITION_FIELDS.map((f) => f.label), [
    'Under contract price', 'Projected fee', 'Asking price', 'Last offer', 'Deal type', 'ARV', 'Cash MAO', 'Rehab costs', 'Novation MAO', 'Offer %', 'List price', 'Under contract date',
  ])
  assert.deepEqual(DISPOSITION_FIELDS.map((f) => f.key), ['buyer_price', 'revenue'])
  const keys = [...ACQUISITION_FIELDS.map((f) => f.key), ...DISPOSITION_FIELDS.map((f) => f.key)]
  for (const calculated of ['under_mao', 'profit', 'expenses_total', 'scheduled_closing_date']) assert.ok(!keys.includes(calculated), calculated)
})

test('the draft shows the stored values; unchanged Save sends nothing', () => {
  const l = lead(), d = l.current_deal
  const draft = acquisitionsDraftOf(l, d)
  assert.deepEqual(draft, {
    price: '185000', projected_fee: '12500', asking_price: '175000', last_offer: '140000', deal_type: 't-cash', arv: '250000',
    cash_mao: '160000', rehab_estimate: '30000', novation_mao: '', offer_pct: '64', list_price: '', under_contract_on: '2027-01-05',
  })
  assert.deepEqual(acquisitionsBody(l, d, draft, choices), { ok: true, body: null })
})

test('Acquisitions body: the lead version always; the Deal version only with a Deal field; unrelated fields not sent', () => {
  const l = lead(), d = l.current_deal
  const leadOnly = acquisitionsBody(l, d, { ...acquisitionsDraftOf(l, d), arv: '260,000', novation_mao: '190000' }, choices)
  assert.deepEqual(leadOnly, { ok: true, body: { expected_version: 7, arv: '260000.00', novation_mao: '190000.00' } })
  const both = acquisitionsBody(l, d, { ...acquisitionsDraftOf(l, d), price: '150000', last_offer: '', under_contract_on: '2027-01-09' }, choices)
  assert.deepEqual(both, { ok: true, body: { expected_version: 7, contract_price: '150000.00', last_offer: null, under_contract_on: '2027-01-09', deal_expected_version: 3 } },
    'a cleared field is null; the Under contract date never carries the scheduled closing date')
})

test('Offer % is stored as entered: never derived from Asking price, Last offer or ARV, and other edits leave it alone', () => {
  const l = lead(), d = l.current_deal
  const figures = acquisitionsBody(l, d, { ...acquisitionsDraftOf(l, d), asking_price: '1', last_offer: '2', arv: '3' }, choices)
  assert.equal('offer_pct' in figures.body, false, 'not recalculated')
  assert.deepEqual(acquisitionsBody(l, d, { ...acquisitionsDraftOf(l, d), offer_pct: '62.5%' }, choices).body, { expected_version: 7, offer_pct: '62.500' })
  assert.deepEqual(acquisitionsBody(l, d, { ...acquisitionsDraftOf(l, d), offer_pct: '' }, choices).body, { expected_version: 7, offer_pct: null })
  assert.deepEqual(parseOfferPct('101.25'), { ok: true, value: '101.250' }, 'no invented range')
  assert.deepEqual(parseOfferPct('-5'), { ok: true, value: '-5.000' }, 'the backend has no range; neither does the form')
  assert.equal(parseOfferPct('1.2345').ok, false)
  assert.equal(parseOfferPct('1234567').ok, false)
  assert.equal(parseOfferPct('abc').ok, false)
  assert.equal(percentText('64.000'), '64%')
  assert.equal(percentText('62.500'), '62.5%')
  assert.equal(percentText(null), null)
})

test('deal type: a change sends the id with the Deal version; to or from Retail Listing the price follows the variant, untouched it is not sent', () => {
  const l = lead(), d = l.current_deal
  assert.deepEqual(acquisitionsBody(l, d, { ...acquisitionsDraftOf(l, d), deal_type: NOVATION.id }, choices).body,
    { expected_version: 7, deal_type: NOVATION.id, deal_expected_version: 3 })
  assert.deepEqual(acquisitionsBody(l, d, { ...acquisitionsDraftOf(l, d), deal_type: LISTING.id }, choices).body,
    { expected_version: 7, deal_type: LISTING.id, deal_expected_version: 3 }, 'the server moves the stored price itself')
  assert.deepEqual(acquisitionsBody(l, d, { ...acquisitionsDraftOf(l, d), deal_type: LISTING.id, price: '249900' }, choices).body,
    { expected_version: 7, listed_at: '249900.00', deal_type: LISTING.id, deal_expected_version: 3 }, 'a new price goes to the new variant')
  const listingDeal = deal({ deal_type: LISTING, contract_price: null, listed_at: '249900.00' })
  const ll = lead({ current_deal: listingDeal })
  assert.equal(acquisitionsDraftOf(ll, listingDeal).price, '249900', 'a listing deal edits listed_at')
  assert.deepEqual(acquisitionsBody(ll, listingDeal, { ...acquisitionsDraftOf(ll, listingDeal), price: '255000' }, choices).body,
    { expected_version: 7, listed_at: '255000.00', deal_expected_version: 3 })
  assert.deepEqual(acquisitionsBody(ll, listingDeal, { ...acquisitionsDraftOf(ll, listingDeal), deal_type: CASH.id, price: '200000' }, choices).body,
    { expected_version: 7, contract_price: '200000.00', deal_type: CASH.id, deal_expected_version: 3 })
})

test('deal-type choices: the Under Contract definition\'s enabled types in order; the deal\'s own type kept when no longer offered', () => {
  const opt = (t, i, listing) => ({ id: t.id, key: t.key, label: t.label, parent_id: null, requires_note: false, requires_reason: false, position: i, contract_fields: !listing, listing_fields: listing })
  const defs = { gates: [{ key: 'under_contract', supported: true, refusal_code: null, form: { fields: [
    { name: 'deal_type', type: 'choice', required: 'yes', required_when: null, otherwise_required: null, depends_on: null, options: [opt(NOVATION, 0, false), opt(LISTING, 1, true)], applies_when: null, default: null },
  ] } }] }
  assert.deepEqual(dealTypeChoices(defs, deal()).map((c) => [c.label, c.listing]), [['Cash', false], ['Novation', false], ['Retail Listing', true]], 'a disabled current type stays first')
  assert.deepEqual(dealTypeChoices(defs, deal({ deal_type: NOVATION })).map((c) => c.label), ['Novation', 'Retail Listing'])
  assert.deepEqual(dealTypeChoices(undefined, deal()).map((c) => c.label), ['Cash'], 'no definition: the current type only')
})

test('validation: money 0 or more with two decimals, empty clears; dates; errors stop the save', () => {
  assert.deepEqual(parseMoney(''), { ok: true, value: null })
  assert.deepEqual(parseMoney('$1,250.5'), { ok: true, value: '1250.50' })
  assert.equal(parseMoney('-1').ok, false)
  assert.equal(parseMoney('1.234').ok, false)
  assert.deepEqual(parseDate(''), { ok: true, value: null })
  assert.equal(parseDate('01/05/2027').ok, false)
  const l = lead(), d = l.current_deal
  const bad = acquisitionsBody(l, d, { ...acquisitionsDraftOf(l, d), arv: 'lots', offer_pct: '1.2345' }, choices)
  assert.equal(bad.ok, false)
  assert.deepEqual(Object.keys(bad.errors).sort(), ['arv', 'offer_pct'])
  assert.equal(decimalDraft('185000.00'), '185000')
  assert.equal(decimalDraft('1250.50'), '1250.5')
})

test('Dispositions body: the Deal\'s version plus the changed figures only; null clears; cancelled and closed deals alike', () => {
  for (const status of ['open', 'cancelled', 'closed']) {
    const d = deal({ status, buyer_price: '200000.00', revenue: null })
    assert.deepEqual(dispositionsDraftOf(d), { buyer_price: '200000', revenue: '' })
    assert.deepEqual(dispositionsBody(d, { buyer_price: '200000', revenue: '15000' }), { ok: true, body: { expected_version: 3, revenue: '15000.00' } }, status)
    assert.deepEqual(dispositionsBody(d, { buyer_price: '', revenue: '' }), { ok: true, body: { expected_version: 3, buyer_price: null } })
    assert.deepEqual(dispositionsBody(d, dispositionsDraftOf(d)), { ok: true, body: null })
  }
  assert.equal(dispositionsBody(deal(), { buyer_price: '-1', revenue: '' }).ok, false)
  assert.equal(dealEditable(deal()), true)
  assert.equal(dealEditable(deal({ version: undefined })), false, 'an older backend without versions is read-only')
})

test('failures: lead or deal version conflicts and a gone or replaced deal reload; field codes map to the form; permission and network are reported', () => {
  for (const code of ['version_conflict', 'deal_version_conflict']) {
    const f = classifyDealEditFailure(new ApiError('Changed.', 409, { code, currentVersion: 9 }))
    assert.equal(f.reload, true, code)
    assert.match(f.message, /changed by someone else/)
  }
  for (const [status, code] of [[409, 'deal_not_current'], [409, 'no_deal'], [404, 'deal_not_found'], [404, 'lead_not_found']]) {
    assert.equal(classifyDealEditFailure(new ApiError('x', status, { code })).reload, true, code)
  }
  const invalid = classifyDealEditFailure(new ApiError('Some deal fields cannot be saved.', 400, { code: 'deal_edit_invalid', fields: { listed_at: [{ code: 'not_allowed' }], deal_type: [{ code: 'option_disabled' }] } }))
  assert.deepEqual(invalid, { message: 'Check the highlighted fields.', reload: false, fields: { price: 'This field doesn’t apply to the chosen deal type.', deal_type: 'That deal type is turned off.' } })
  const drf = classifyDealEditFailure(new ApiError('Invalid.', 400, { code: 'invalid_request', fields: { offer_pct: ['Ensure that there are no more than 9 digits in total.'] } }))
  assert.deepEqual(drf.fields, { offer_pct: 'Ensure that there are no more than 9 digits in total.' })
  const denied = classifyDealEditFailure(new ApiError('No.', 403, { code: 'not_authorized' }))
  assert.deepEqual([denied.reload, /permission/.test(denied.message)], [false, true])
  const offline = classifyDealEditFailure(new TypeError('fetch failed'))
  assert.equal(offline.reload, false)
  assert.match(offline.message, /reach the server/)
})

// --- the editing session's baseline (lost-update guard) -------------------------------------------

test('baseline: a frozen copy of the 12 Acquisitions fields and the deal id; later cache updates never change it', () => {
  const l = lead()
  const b = acquisitionsBaselineOf(l, l.current_deal)
  assert.equal(b.dealId, DID)
  assert.deepEqual(Object.keys(b.values), ACQUISITION_FIELDS.map((f) => f.key))
  assert.deepEqual([b.values.price, b.values.arv, b.values.offer_pct, b.values.deal_type, b.values.under_contract_on, b.values.novation_mao],
    ['185000.00', '250000.00', '64.000', CASH.id, '2027-01-05', null])
  assert.ok(Object.isFrozen(b) && Object.isFrozen(b.values))
  assert.throws(() => { 'use strict'; b.values.arv = '1' }, TypeError)
  l.arv = '999.00' // the cached object changing does not reach the baseline
  assert.equal(b.values.arv, '250000.00')
  const d = dispositionsBaselineOf(deal({ buyer_price: '200000.00' }))
  assert.deepEqual(d, { dealId: DID, values: { buyer_price: '200000.00', revenue: null } })
  assert.ok(Object.isFrozen(d.values))
})

test('conflict: any form field changed since the baseline (lead or deal side, price variant, type, date, %, cleared); another deal is all fields', () => {
  const b = acquisitionsBaselineOf(lead(), deal())
  const changed = (leadOver, dealOver = {}) => acquisitionsChangedSince(b, lead(leadOver), deal(dealOver))
  assert.deepEqual(changed({}), [])
  assert.deepEqual(changed({ arv: '255000.00' }), ['arv'])
  assert.deepEqual(changed({ cash_mao: null }), ['cash_mao'], 'cleared by someone')
  assert.deepEqual(changed({ novation_mao: '1.00' }), ['novation_mao'], 'set from empty')
  assert.deepEqual(changed({ offer_pct: '65.000' }), ['offer_pct'])
  assert.deepEqual(changed({}, { contract_price: '186000.00' }), ['price'])
  assert.deepEqual(changed({}, { projected_fee: '1.00', under_contract_on: '2027-01-06' }), ['projected_fee', 'under_contract_on'])
  assert.deepEqual(changed({}, { deal_type: NOVATION }), ['deal_type'])
  assert.deepEqual(changed({}, { deal_type: LISTING, listed_at: '185000.00', contract_price: null }), ['deal_type'], 'the price follows the variant: same amount, only the type changed')
  assert.deepEqual(changed({}, { id: 'another-deal' }), ACQUISITION_FIELDS.map((f) => f.key))
})

test('no conflict: the same values in another spelling (trailing zeros, null vs ""), and changes outside the form', () => {
  const b = acquisitionsBaselineOf(lead(), deal())
  assert.deepEqual(acquisitionsChangedSince(b, lead({ arv: '250000', offer_pct: '64', novation_mao: '' }), deal({ contract_price: '185000.0' })), [])
  const outside = lead({
    version: 12, tags: [{ id: 't', name: 'Vacant', color: '' }], stage: { id: 's2' }, temperature: 'hot', notes: 'x',
  })
  const outsideDeal = deal({ version: 9, expenses: [{ id: 'e1' }], expenses_total: '500.00', profit: '1.00', buyer_price: '1.00', revenue: '2.00', scheduled_closing_date: '2027-03-01', status: 'cancelled' })
  assert.deepEqual(acquisitionsChangedSince(b, outside, outsideDeal), [], 'versions, tags, stage, expenses, Profit, Dispositions figures, closing date, status')
})

test('Dispositions conflict: Buyer price or Revenue changed (or another deal); Acquisitions fields and expenses are outside it', () => {
  const b = dispositionsBaselineOf(deal({ buyer_price: '200000.00' }))
  assert.deepEqual(dispositionsChangedSince(b, deal({ buyer_price: '200000', version: 8, contract_price: '1.00', expenses_total: '9.00' })), [])
  assert.deepEqual(dispositionsChangedSince(b, deal({ buyer_price: '201000.00' })), ['buyer_price'])
  assert.deepEqual(dispositionsChangedSince(b, deal({ buyer_price: '200000.00', revenue: '1.00' })), ['revenue'])
  assert.deepEqual(dispositionsChangedSince(b, deal({ id: 'x', buyer_price: '200000.00' })), ['buyer_price', 'revenue'])
})

test('after a tag-only update the body uses the latest version and only the user\'s changes', () => {
  const start = lead()
  const draft = { ...acquisitionsDraftOf(start, start.current_deal), arv: '260000', last_offer: '145,000' }
  const latest = lead({ version: 8, tags: [{ id: 't', name: 'Vacant', color: '' }] })
  assert.deepEqual(acquisitionsChangedSince(acquisitionsBaselineOf(start, start.current_deal), latest, latest.current_deal), [])
  const built = acquisitionsBody(latest, latest.current_deal, draft, choices)
  assert.deepEqual(built, { ok: true, body: { expected_version: 8, arv: '260000.00', last_offer: '145000.00' } })
  assert.equal(EDIT_CONFLICT_MESSAGE, 'This deal changed while you were editing. Reload it before saving.')
})
