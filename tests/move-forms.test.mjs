// D2.2c gated moves: the move-form API service and the pure form logic (lookup, dependent options,
// conditional requiredness, value clearing, the Cancelled payload, server field errors, request ids).
// The fixtures mirror GET /companies/{id}/move-forms/ exactly as move_form_serializers.py shapes it.
// Run: npm run test:board   (Node 24 loads the real TypeScript modules by stripping their types)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fetchMoveForms, moveFormsPath } from '../src/services/api/moveForms.ts'
import {
  afterSubmission, blockedFields, blockedMessage, fallbackMayOpen, isUsableForm, ownsDialog,
  buildForm, changeValue, chosenOption, DIALOG_GATES, dialogTitle, emptyValues, presetValues, fieldErrorsOf, fieldMessage, fieldOf, formFor, gateDefinition, isRequired, isShown,
  localErrors, needsOptionReload, newRequestId, NOTE_MAX, opensDialog, optionsFor, sanitizeValues, withoutRefusedOptions,
} from '../src/lib/move-forms.ts'

const CID = '11111111-1111-4111-8111-111111111111'
const id = (n) => `aaaaaaaa-aaaa-4aaa-8aaa-${String(n).padStart(12, '0')}`
const opt = (n, key, label, over = {}) => ({ id: id(n), key, label, parent_id: null, requires_note: false, requires_reason: false, ...over })

// Categories: Seller Issues (has reasons), Title Issues (no reasons), Other-like "Buyer Issues" (has a reason needing a note).
const SELLER = opt(1, 'seller_issues', 'Seller Issues', { requires_reason: true })
const TITLE = opt(2, 'title_issues', 'Title Issues')
const BUYER = opt(3, 'buyer_issues', 'Buyer Issues', { requires_reason: true })
const R_PRICE = opt(11, 'price', 'Price', { parent_id: SELLER.id })
const R_MIND = opt(12, 'changed_mind', 'Changed mind', { parent_id: SELLER.id })
const R_OTHER = opt(13, 'other', 'Other', { parent_id: SELLER.id, requires_note: true })
const R_FUNDS = opt(21, 'no_funds', 'No funds', { parent_id: BUYER.id })

const cancelledForm = (categories = [SELLER, TITLE, BUYER], reasons = [R_PRICE, R_MIND, R_OTHER, R_FUNDS]) => ({
  fields: [
    { name: 'category', type: 'choice', required: 'yes', required_when: null, otherwise_required: null, depends_on: null, options: categories },
    { name: 'reason', type: 'choice', required: 'conditional', required_when: { field: 'category', option_flag: 'requires_reason' }, otherwise_required: 'no', depends_on: 'category', options: reasons },
    { name: 'note', type: 'text', required: 'conditional', required_when: { field: 'reason', option_flag: 'requires_note' }, otherwise_required: 'no', depends_on: null, options: null },
  ],
})
const coldForm = { fields: [{ name: 'reason', type: 'choice', required: 'yes', required_when: null, otherwise_required: null, depends_on: null, options: [opt(31, 'low_equity', 'Low equity')] }] }
const defs = (cancelled = cancelledForm()) => ({
  gates: [
    { key: 'cold', supported: true, refusal_code: null, form: coldForm },
    { key: 'dead', supported: false, refusal_code: 'move_gate_unsupported', form: null },
    { key: 'cancelled', supported: true, refusal_code: null, form: cancelled },
  ],
})

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

// --- API service ----------------------------------------------------------------------------------

test('moveFormsPath is the company-scoped move-forms route, encoded', () => {
  assert.equal(moveFormsPath(CID), `/companies/${CID}/move-forms/`)
  assert.equal(moveFormsPath('a/b'), '/companies/a%2Fb/move-forms/')
})

test('fetchMoveForms GETs the route with the signal and returns the body as is', async () => {
  const calls = []
  const body = defs()
  const get = async (path, sig) => { calls.push([path, sig]); return body }
  const signal = new AbortController().signal
  assert.equal(await fetchMoveForms(get, CID, signal), body)
  assert.equal(calls.length, 1)
  assert.equal(calls[0][0], `/companies/${CID}/move-forms/`)
  assert.equal(calls[0][1], signal)
  void json
})

// --- lookup ---------------------------------------------------------------------------------------

test('gateDefinition / formFor find a gate; formFor needs it supported and published', () => {
  const d = defs()
  assert.equal(gateDefinition(d, 'cancelled').key, 'cancelled')
  assert.equal(gateDefinition(d, 'nope'), null)
  assert.equal(gateDefinition(null, 'cancelled'), null)
  assert.ok(formFor(d, 'cancelled'))
  assert.equal(formFor(d, 'dead'), null, 'unsupported and no form')
  assert.equal(formFor({ gates: [{ key: 'cancelled', supported: false, refusal_code: 'x', form: cancelledForm() }] }, 'cancelled'), null, 'readable but unsupported')
  assert.equal(formFor({ gates: [{ key: 'cancelled', supported: true, refusal_code: null, form: null }] }, 'cancelled'), null, 'supported but unpublished')
  assert.equal(formFor(undefined, 'cancelled'), null)
})

test('opensDialog: only a supported gate this frontend has a dialog for (Cancelled; Cold and Dead since D1a-2; Under Contract since D2.2c-4)', () => {
  assert.deepEqual(Object.keys(DIALOG_GATES).sort(), ['cancelled', 'cold', 'dead', 'under_contract'])
  assert.equal(DIALOG_GATES.cancelled, 'Move to Cancelled')
  assert.equal(DIALOG_GATES.under_contract, 'Move to Under Contract')
  assert.equal(opensDialog({ key: 'under_contract', supported: true }), true, 'D2.2c-4: the hand-off')
  assert.equal(opensDialog({ key: 'under_contract', supported: false }), false, 'never while the server does not accept it')
  assert.equal(opensDialog({ key: 'cancelled', supported: true }), true)
  assert.equal(opensDialog({ key: 'cancelled', supported: false }), false)
  assert.equal(opensDialog({ key: 'cold', supported: true }), true, 'D1a-2: the Lead Detail picker enters Cold')
  assert.equal(opensDialog({ key: 'dead', supported: true }), true, 'D1a-2: the Lead Detail picker enters Dead')
  assert.equal(opensDialog({ key: 'cold', supported: false }), false, 'never for a gate the server does not accept')
  for (const key of ['comping', 'offer_ready', 'offers_made', 'pre_operation_hold']) {
    assert.equal(opensDialog({ key, supported: true }), false, `${key}: no dialog here`)
  }
  assert.equal(opensDialog(null), false)
  assert.equal(opensDialog(undefined), false)
  assert.equal(opensDialog({ key: 'toString', supported: true }), false, 'no prototype keys')
})

test('dialogTitle [LEO]: Cancelled is fixed; Cold and Dead follow the destination stage', () => {
  assert.equal(dialogTitle('cancelled', 'Cancelled'), 'Move to Cancelled')
  assert.equal(dialogTitle('cold', 'Unresponsive'), 'Move to Unresponsive')
  assert.equal(dialogTitle('cold', 'Nurture'), 'Move to Nurture')
  assert.equal(dialogTitle('dead', 'Dead'), 'Move to Dead')
  assert.equal(dialogTitle('dead', 'Sold'), 'Move to Sold')
  assert.equal(dialogTitle('dead', 'Not Selling'), 'Move to Not Selling')
  assert.equal(dialogTitle('toString', 'X'), 'Move to X', 'no prototype keys')
})

test('presetValues [LEO]: Dead preselects the reason whose KEY is the destination stage key; Cold and Cancelled open empty', () => {
  const SOLD = opt(41, 'sold', 'Sold')
  const NOT_SELLING = opt(42, 'not_selling', 'Not Selling')
  const SPAM = opt(43, 'spam', 'Spam')
  const deadForm = { fields: [
    { name: 'reason', type: 'choice', required: 'yes', required_when: null, otherwise_required: null, depends_on: null, options: [SOLD, NOT_SELLING, SPAM] },
    { name: 'note', type: 'text', required: 'no', required_when: null, otherwise_required: null, depends_on: null, options: null },
  ] }
  assert.deepEqual(presetValues('dead', deadForm, 'sold'), { reason: SOLD.id, note: '' })
  assert.deepEqual(presetValues('dead', deadForm, 'not_selling'), { reason: NOT_SELLING.id, note: '' })
  assert.deepEqual(presetValues('dead', deadForm, 'dead'), { reason: '', note: '' }, 'Dead: nothing chosen')
  assert.deepEqual(presetValues('dead', deadForm, undefined), { reason: '', note: '' })
  // A renamed label never decides: only the key does.
  const renamed = { fields: [{ ...deadForm.fields[0], options: [{ ...SOLD, label: 'Already sold' }] }, deadForm.fields[1]] }
  assert.deepEqual(presetValues('dead', renamed, 'sold'), { reason: SOLD.id, note: '' })
  const labelOnly = { fields: [{ ...deadForm.fields[0], options: [opt(44, 'sold_elsewhere', 'Sold')] }, deadForm.fields[1]] }
  assert.deepEqual(presetValues('dead', labelOnly, 'sold'), { reason: '', note: '' }, 'a matching label alone is not enough')
  assert.deepEqual(presetValues('cold', coldForm, 'unresponsive'), { reason: '' }, 'Cold: nothing chosen')
  assert.deepEqual(presetValues('cancelled', cancelledForm(), 'cancelled'), { category: '', reason: '', note: '' })
})

// --- dependent options and requiredness ------------------------------------------------------------

test('a dependent choice offers nothing until its parent is chosen, then only that parent’s options', () => {
  const f = cancelledForm()
  const reason = fieldOf(f, 'reason')
  assert.deepEqual(optionsFor(f, reason, emptyValues(f)), [])
  assert.deepEqual(optionsFor(f, reason, { category: SELLER.id }).map((o) => o.key), ['price', 'changed_mind', 'other'])
  assert.deepEqual(optionsFor(f, reason, { category: BUYER.id }).map((o) => o.key), ['no_funds'])
  assert.deepEqual(optionsFor(f, reason, { category: TITLE.id }), [])
  assert.deepEqual(optionsFor(f, fieldOf(f, 'category'), {}).map((o) => o.key), ['seller_issues', 'title_issues', 'buyer_issues'], 'server order kept')
})

test('isShown: text always; a choice only while it has options (Title Issues hides the reason)', () => {
  const f = cancelledForm()
  assert.equal(isShown(f, fieldOf(f, 'note'), {}), true)
  assert.equal(isShown(f, fieldOf(f, 'category'), {}), true)
  assert.equal(isShown(f, fieldOf(f, 'reason'), {}), false)
  assert.equal(isShown(f, fieldOf(f, 'reason'), { category: SELLER.id }), true)
  assert.equal(isShown(f, fieldOf(f, 'reason'), { category: TITLE.id }), false)
})

test('chosenOption finds the chosen option of a choice, or null', () => {
  const f = cancelledForm()
  assert.equal(chosenOption(f, { category: SELLER.id }, 'category'), SELLER)
  assert.equal(chosenOption(f, { category: '' }, 'category'), null)
  assert.equal(chosenOption(f, { category: id(999) }, 'category'), null)
  assert.equal(chosenOption(f, { note: 'x' }, 'note'), null, 'text fields have no options')
})

test('isRequired: yes enforced; conditional follows the chosen option’s flag; otherwise_required otherwise', () => {
  const f = cancelledForm()
  const [category, reason, note] = f.fields
  assert.equal(isRequired(f, category, {}), true)
  assert.equal(isRequired(f, reason, {}), false, 'no category yet')
  assert.equal(isRequired(f, reason, { category: SELLER.id }), true, 'requires_reason')
  assert.equal(isRequired(f, reason, { category: TITLE.id }), false, 'Title Issues: no reasons')
  assert.equal(isRequired(f, note, { category: SELLER.id, reason: R_PRICE.id }), false)
  assert.equal(isRequired(f, note, { category: SELLER.id, reason: R_OTHER.id }), true, 'Other: requires_note')
})

test('isRequired never enforces "unknown", nor "conditional" whose fallback is unknown', () => {
  const unknown = { name: 'x', type: 'text', required: 'unknown', required_when: null, otherwise_required: null, depends_on: null, options: null }
  const condUnknown = { name: 'y', type: 'text', required: 'conditional', required_when: { field: 'category', option_flag: 'requires_note' }, otherwise_required: 'unknown', depends_on: null, options: null }
  const f = { fields: [...cancelledForm().fields, unknown, condUnknown] }
  assert.equal(isRequired(f, unknown, {}), false)
  assert.equal(isRequired(f, condUnknown, { category: SELLER.id }), false)
  assert.equal(isRequired(f, fieldOf(f, 'category'), {}), true)
  assert.deepEqual(localErrors(f, { category: TITLE.id }), {}, 'unknown fields never block a send')
})

test('localErrors: required fields, the Other note (whitespace is empty), and the note cap', () => {
  const f = cancelledForm()
  assert.deepEqual(localErrors(f, emptyValues(f)), { category: 'required' })
  assert.deepEqual(localErrors(f, { category: SELLER.id, reason: '', note: '' }), { reason: 'required' })
  assert.deepEqual(localErrors(f, { category: TITLE.id, reason: '', note: '' }), {}, 'Title Issues needs no reason')
  assert.deepEqual(localErrors(f, { category: SELLER.id, reason: R_OTHER.id, note: '   ' }), { note: 'required' })
  assert.deepEqual(localErrors(f, { category: SELLER.id, reason: R_OTHER.id, note: ' why ' }), {})
  assert.deepEqual(localErrors(f, { category: SELLER.id, reason: R_PRICE.id, note: 'x'.repeat(NOTE_MAX + 1) }), { note: 'too_long' })
  assert.deepEqual(localErrors(f, { category: SELLER.id, reason: R_PRICE.id, note: ` ${'x'.repeat(NOTE_MAX)} ` }), {}, 'the cap counts the trimmed note')
})

// --- value changes -------------------------------------------------------------------------------

test('changeValue: a category change clears reason and note; a reason change keeps the note', () => {
  const f = cancelledForm()
  const filled = { category: SELLER.id, reason: R_OTHER.id, note: 'kept?' }
  assert.deepEqual(changeValue(f, filled, 'category', BUYER.id), { category: BUYER.id, reason: '', note: '' })
  assert.deepEqual(changeValue(f, filled, 'category', ''), { category: '', reason: '', note: '' })
  assert.deepEqual(changeValue(f, filled, 'reason', R_PRICE.id), { category: SELLER.id, reason: R_PRICE.id, note: 'kept?' })
  assert.deepEqual(changeValue(f, filled, 'note', 'new'), { ...filled, note: 'new' })
  assert.deepEqual(changeValue(f, filled, 'category', SELLER.id), filled, 'choosing the same category clears nothing')
})

test('sanitizeValues clears a choice no longer offered (with its dependents), in field order', () => {
  const values = { category: SELLER.id, reason: R_OTHER.id, note: 'n' }
  assert.equal(sanitizeValues(cancelledForm(), values), values, 'nothing changed: same object')
  // The reason was disabled meanwhile: it goes; the category and the typed note stay (as on a reason change).
  assert.deepEqual(sanitizeValues(cancelledForm(undefined, [R_PRICE, R_MIND, R_FUNDS]), values), { category: SELLER.id, reason: '', note: 'n' })
  // The category was disabled meanwhile: everything goes.
  assert.deepEqual(sanitizeValues(cancelledForm([TITLE, BUYER]), values), { category: '', reason: '', note: '' })
})

test('withoutRefusedOptions clears the fields the server refused an option for, with their dependents', () => {
  const f = cancelledForm()
  const values = { category: SELLER.id, reason: R_OTHER.id, note: 'n' }
  assert.deepEqual(withoutRefusedOptions(f, values, { reason: 'option_disabled' }), { category: SELLER.id, reason: '', note: 'n' }, 'the typed note stays')
  assert.deepEqual(withoutRefusedOptions(f, values, { category: 'option_not_found' }), { category: '', reason: '', note: '' })
  assert.deepEqual(withoutRefusedOptions(f, values, { note: 'required' }), values, 'other codes clear nothing')
  assert.deepEqual(withoutRefusedOptions(f, values, { ghost: 'option_disabled' }), values, 'unknown fields are ignored')
})

// --- the Cancelled payload -----------------------------------------------------------------------

test('buildForm (Cancelled): ids, a null reason for Title Issues, a trimmed note, an empty note omitted', () => {
  const f = cancelledForm()
  assert.deepEqual(buildForm('cancelled', f, { category: SELLER.id, reason: R_PRICE.id, note: '' }), { gate: 'cancelled', category: SELLER.id, reason: R_PRICE.id })
  assert.deepEqual(buildForm('cancelled', f, { category: TITLE.id, reason: '', note: '   ' }), { gate: 'cancelled', category: TITLE.id, reason: null })
  assert.deepEqual(buildForm('cancelled', f, { category: SELLER.id, reason: R_OTHER.id, note: '  the seller left  ' }), { gate: 'cancelled', category: SELLER.id, reason: R_OTHER.id, note: 'the seller left' })
  assert.deepEqual(buildForm('cancelled', f, { category: TITLE.id, reason: '', note: 'optional words' }), { gate: 'cancelled', category: TITLE.id, reason: null, note: 'optional words' })
})

test('buildForm sends only the definition’s fields (no stray values, no hardcoded fields)', () => {
  const f = cancelledForm()
  assert.deepEqual(buildForm('cancelled', f, { category: TITLE.id, reason: '', note: '', stray: 'x' }), { gate: 'cancelled', category: TITLE.id, reason: null })
  assert.deepEqual(buildForm('cold', coldForm, { reason: id(31) }), { gate: 'cold', reason: id(31) })
})

// --- server field errors --------------------------------------------------------------------------

test('fieldErrorsOf reads move_form_invalid fields ({name: [{code}]}) as the first code per field', () => {
  assert.deepEqual(fieldErrorsOf({ reason: [{ code: 'option_disabled' }], note: [{ code: 'required' }, { code: 'x' }] }), { reason: 'option_disabled', note: 'required' })
  assert.deepEqual(fieldErrorsOf({ note: ['too_long'] }), { note: 'too_long' })
  assert.deepEqual(fieldErrorsOf({ a: [], b: [{}], c: [{ code: '' }], d: null }), {})
  assert.deepEqual(fieldErrorsOf(null), {})
  assert.deepEqual(fieldErrorsOf(undefined), {})
})

test('needsOptionReload: only option codes', () => {
  assert.equal(needsOptionReload({ reason: 'option_disabled' }), true)
  assert.equal(needsOptionReload({ category: 'option_not_found' }), true)
  assert.equal(needsOptionReload({ reason: 'option_wrong_category' }), true)
  assert.equal(needsOptionReload({ note: 'required', reason: 'not_allowed' }), false)
  assert.equal(needsOptionReload({}), false)
})

test('fieldMessage: neutral words for every backend field code', () => {
  const choice = { name: 'reason', type: 'choice' }
  const text = { name: 'note', type: 'text' }
  assert.equal(fieldMessage({ name: 'category', type: 'choice' }, 'required'), 'Choose a category.')
  assert.equal(fieldMessage(text, 'required'), 'Enter a note.')
  assert.equal(fieldMessage(choice, 'not_allowed'), 'No reason applies here. Clear it and try again.')
  assert.equal(fieldMessage(text, 'too_long'), 'The note is too long (10,000 characters at most).')
  for (const code of ['option_not_found', 'option_disabled', 'option_wrong_category']) assert.equal(fieldMessage(choice, code), 'That reason is no longer available. Choose another.')
  assert.equal(fieldMessage(choice, 'invalid'), 'Choose a valid reason.')
  assert.equal(fieldMessage(choice, 'something_new'), 'Check the reason.')
})

// --- request ids ---------------------------------------------------------------------------------

const UUID4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

test('newRequestId: a fresh UUID v4 each time', () => {
  const a = newRequestId()
  const b = newRequestId()
  assert.match(a, UUID4)
  assert.match(b, UUID4)
  assert.notEqual(a, b)
})

test('newRequestId falls back to getRandomValues without randomUUID (an insecure context)', (t) => {
  const real = globalThis.crypto
  const fake = { getRandomValues: (arr) => real.getRandomValues(arr) }
  Object.defineProperty(globalThis, 'crypto', { value: fake, configurable: true })
  t.after(() => Object.defineProperty(globalThis, 'crypto', { value: real, configurable: true }))
  const ids = new Set(Array.from({ length: 50 }, () => newRequestId()))
  assert.equal(ids.size, 50)
  for (const v of ids) assert.match(v, UUID4)
})

// --- review hardening: L1 blocked fields, L5 malformed definitions, L2 dialog ownership -----------

test('L1 blockedFields: no categories at all blocks the required category', () => {
  const f = cancelledForm([], [])
  assert.deepEqual(blockedFields(f, emptyValues(f)).map((x) => x.name), ['category'])
  assert.equal(isShown(f, fieldOf(f, 'category'), {}), false, 'the empty choice itself is not drawn')
  assert.equal(blockedMessage(blockedFields(f, {})), "No category choices are available right now, so this move can't be completed.")
})

test('L1 blockedFields: a category without reasons that does not require one blocks nothing', () => {
  const f = cancelledForm()
  assert.deepEqual(blockedFields(f, { category: TITLE.id }), [])
  assert.deepEqual(localErrors(f, { category: TITLE.id }), {})
  assert.deepEqual(blockedFields(f, emptyValues(f)), [], 'a dependent reason waits for its category')
  assert.deepEqual(blockedFields(f, { category: SELLER.id }), [], 'reasons on offer')
})

test('L1 blockedFields: a category the backend says requires a reason, with none on offer, blocks the reason', () => {
  // Seller Issues says requires_reason, but none of its reasons is listed (stale or inconsistent data).
  const f = cancelledForm(undefined, [R_FUNDS])
  assert.deepEqual(blockedFields(f, { category: SELLER.id }).map((x) => x.name), ['reason'])
  assert.deepEqual(localErrors(f, { category: SELLER.id }), { reason: 'required' })
  assert.equal(blockedMessage([{ name: 'category' }, { name: 'reason' }]), "No category and reason choices are available right now, so this move can't be completed.")
})

test('L5 malformed definitions are unavailable, never drawn; valid ones are returned as is', () => {
  const valid = cancelledForm()
  const d = (form) => ({ gates: [{ key: 'cancelled', supported: true, refusal_code: null, form }] })
  assert.equal(formFor(d(valid), 'cancelled'), valid, 'the same object, unchanged')
  assert.equal(isUsableForm(valid), true)
  for (const bad of [{}, { fields: null }, { fields: 'x' }, { fields: [null] }, { fields: [{ type: 'choice', options: [] }] },
    { fields: [{ name: 'category', type: 'select', options: [] }] }, { fields: [{ name: 'category', type: 'choice', options: 'x' }] },
    { fields: [{ name: 'category', type: 'choice', options: [{ label: 'No id' }] }] }, []]) {
    assert.equal(formFor(d(bad), 'cancelled'), null, JSON.stringify(bad))
  }
  assert.equal(formFor({ gates: null }, 'cancelled'), null, 'gates not a list')
  assert.equal(formFor({}, 'cancelled'), null)
  assert.equal(formFor({ gates: [null, 'x'] }, 'cancelled'), null)
  assert.equal(formFor({ gates: [{ key: 'cancelled', supported: 'yes', form: valid }] }, 'cancelled'), null, 'supported must be true')
})

test('L2 a submission changes the dialog only while it is still that submission’s dialog', () => {
  const mine = { requestId: 'r1', lead: 'C1' }
  const other = { requestId: 'r2', lead: 'C2' }
  const fresh = () => 'r3'
  assert.equal(ownsDialog(mine, 'r1'), true)
  assert.equal(ownsDialog(other, 'r1'), false)
  assert.equal(ownsDialog(null, 'r1'), false)
  assert.equal(afterSubmission(mine, 'r1', 'done', fresh), null, 'its own dialog closes')
  assert.deepEqual(afterSubmission(mine, 'r1', 'refused', fresh), { requestId: 'r3', lead: 'C1' }, 'its own dialog gets a fresh id')
  assert.equal(afterSubmission(other, 'r1', 'done', fresh), other, 'a late answer never closes a newer dialog')
  assert.equal(afterSubmission(other, 'r1', 'refused', fresh), other, 'nor rewrites its id')
  assert.equal(afterSubmission(null, 'r1', 'done', fresh), null)
  assert.equal(fallbackMayOpen(null), true)
  assert.equal(fallbackMayOpen(mine), false, 'a fallback never replaces an open dialog')
})
