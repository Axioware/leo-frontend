// D2.3b-2: the current Deal's expenses: API paths and bodies, categories, amount and percentage
// parsing, the Closing costs / Commission helpers, display of the backend's total and Profit, the
// cache update after a write, and how failures are reported.
// Run: npm run test:board   (Node 24 loads the real TypeScript modules by stripping their types)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { QueryClient } from '@tanstack/query-core'
import { ApiError } from '../src/services/api/errors.ts'
import { addExpense, deleteExpense, expensePath, expensesPath, fetchExpenses, updateExpense } from '../src/services/api/expenses.ts'
import {
  DEFAULT_EXPENSE_CATEGORY, EXPENSE_CATEGORIES, amountFromPercent, checkDraft, classifyExpenseFailure, closingCostsSuggestion, createBody, draftOf,
  emptyDraft, expenseFigures, moneyText, parseAmount, parsePercent, percentHelperOf, updateBody,
} from '../src/lib/deal-expenses.ts'
import { applyLeadWrite, leadKeys, reloadLead } from '../src/lib/lead-detail.ts'
import { boardKeys } from '../src/lib/board-view.ts'

const CID = '11111111-1111-4111-8111-111111111111'
const LID = '44444444-4444-4444-8444-444444444444'
const DID = '55555555-5555-4555-8555-555555555555'
const XID = '66666666-6666-4666-8666-666666666666'
const BASE = `/companies/${CID}/leads/${LID}/deals/${DID}/expenses/`

const expense = (over = {}) => ({ id: XID, category: 'rehab', category_label: 'Rehab', amount: '2400.00', note: 'Roof', version: 3, created_at: '', updated_at: '', ...over })
const recorder = (answer = { id: LID }) => {
  const calls = []
  return { calls, fn: async (...args) => { calls.push(args); return answer } }
}

test('paths: .../leads/{lead}/deals/{deal}/expenses/[{expense}/], every id encoded', () => {
  assert.equal(expensesPath(CID, LID, DID), BASE)
  assert.equal(expensePath(CID, LID, DID, XID), `${BASE}${XID}/`)
  assert.equal(expensePath(CID, LID, 'a/b', '../x'), `/companies/${CID}/leads/${LID}/deals/a%2Fb/expenses/..%2Fx/`, 'an id can never change the path')
})

test('add: POST once with category, amount and note only; answers the lead detail', async () => {
  const r = recorder({ id: LID, version: 6 })
  const lead = await addExpense(r.fn, CID, LID, DID, { category: 'closing_costs', amount: '3700.00', note: '', percent: '2' })
  assert.deepEqual(r.calls, [[BASE, { category: 'closing_costs', amount: '3700.00', note: '' }]], 'never a percentage or anything else')
  assert.deepEqual(lead, { id: LID, version: 6 })
})

test('edit: PATCH with the expense\'s expected_version and only the given fields; delete: ?expected_version=N, no body', async () => {
  const patch = recorder()
  await updateExpense(patch.fn, CID, LID, DID, XID, { expected_version: 3, amount: '2600.00' })
  assert.deepEqual(patch.calls, [[`${BASE}${XID}/`, { expected_version: 3, amount: '2600.00' }]])
  const del = recorder()
  await deleteExpense(del.fn, CID, LID, DID, XID, 4)
  assert.deepEqual(del.calls, [[`${BASE}${XID}/?expected_version=4`]])
  const get = recorder({ deal: DID, expenses: [], expenses_total: '0.00', profit: null })
  const signal = new AbortController().signal
  await fetchExpenses(get.fn, CID, LID, DID, signal)
  assert.deepEqual(get.calls, [[BASE, signal]])
})

test('categories: LEO\'s ten in order, Rehab the default; only Closing costs and Commission have a percent helper', () => {
  assert.deepEqual(EXPENSE_CATEGORIES.map((c) => [c.key, c.label]), [
    ['rehab', 'Rehab'], ['holding', 'Holding'], ['acquisition', 'Acquisition'], ['marketing', 'Marketing'], ['dispo', 'Dispo'],
    ['closing_costs', 'Closing costs'], ['commission', 'Commission'], ['buyer_credit', 'Buyer credit'], ['seller_credit', 'Seller credit'], ['other', 'Other'],
  ])
  assert.equal(DEFAULT_EXPENSE_CATEGORY, 'rehab')
  assert.equal(emptyDraft().category, 'rehab')
  assert.deepEqual(EXPENSE_CATEGORIES.filter((c) => percentHelperOf(c.key)).map((c) => c.key), ['closing_costs', 'commission'])
})

test('amount: "$" and commas allowed, two decimals at most, 0 or more, 12 digits before the point', () => {
  for (const [input, value] of [['1250', '1250.00'], ['$1,250.5', '1250.50'], ['0', '0.00'], ['.5', '0.50'], ['007', '7.00'], [' 99.99 ', '99.99'], ['999999999999.99', '999999999999.99']]) {
    assert.deepEqual(parseAmount(input), { ok: true, value }, input)
  }
  assert.equal(parseAmount('').ok, false)
  assert.match(parseAmount('-5').error, /0 or more/)
  assert.match(parseAmount('1.234').error, /two decimal/)
  assert.match(parseAmount('1e5').error, /number/)
  assert.match(parseAmount('.').error, /number/)
  assert.match(parseAmount('1000000000000').error, /too large/)
})

test('percent helpers: exact decimal maths rounded to cents; missing or malformed inputs offer nothing', () => {
  assert.equal(amountFromPercent('200000.00', '2.5'), '5000.00')
  assert.equal(amountFromPercent('185000.00', '2'), '3700.00')
  assert.equal(amountFromPercent('123456.78', '3'), '3703.70', '3703.7034 -> cents')
  assert.equal(amountFromPercent('0.10', '5'), '0.01', 'half a cent rounds up')
  assert.equal(amountFromPercent('0.10', '4'), '0.00')
  assert.equal(amountFromPercent('0.1', '33.333'), '0.03')
  for (const [b, p] of [[null, '2'], ['200000.00', null], [undefined, '2'], ['abc', '2'], ['200000', 'x'], ['-5', '2']]) assert.equal(amountFromPercent(b, p), null, `${b} ${p}`)
  assert.equal(parsePercent('2.5%'), '2.5')
  assert.equal(parsePercent(' 3 '), '3')
  assert.equal(parsePercent('.5'), '0.5')
  for (const bad of ['', '-1', 'two', '2..5']) assert.equal(parsePercent(bad), null, bad)
  assert.equal(closingCostsSuggestion('185000.00'), '3700.00', '2% of the contract price')
  assert.equal(closingCostsSuggestion(null), null, 'no contract price: no suggestion')
})

test('display: the server\'s figures; null or malformed is "—"; negative Profit is shown; an older backend has no expenses', () => {
  assert.equal(moneyText('6100.50'), '$6,100.50')
  assert.equal(moneyText('2400.00'), '$2,400')
  assert.equal(moneyText('-5000.00'), '-$5,000')
  assert.equal(moneyText(null), '—')
  assert.equal(moneyText(undefined), '—')
  assert.equal(moneyText('lots'), '—')
  const deal = { expenses: [expense()], expenses_total: '2400.00', profit: '-100.00' }
  assert.deepEqual(expenseFigures(deal), { expenses: [expense()], total: '2400.00', profit: '-100.00', supported: true })
  assert.deepEqual(expenseFigures({ expenses: [], expenses_total: '0.00', profit: null }), { expenses: [], total: '0.00', profit: null, supported: true })
  assert.deepEqual(expenseFigures({}), { expenses: [], total: null, profit: null, supported: false }, 'nothing invented for an older backend')
})

test('drafts: checked before sending; the PATCH body carries the version and only what changed (null when nothing did)', () => {
  assert.deepEqual(checkDraft({ category: 'rehab', amount: '', note: '' }), { ok: false, errors: { amount: 'Enter an amount.' } })
  assert.equal(checkDraft({ category: 'rehab', amount: '1', note: 'x'.repeat(2001) }).ok, false)
  assert.deepEqual(checkDraft({ category: 'rehab', amount: '1,000', note: '  Roof  ' }), { ok: true, amount: '1000.00', note: 'Roof' })
  assert.deepEqual(createBody({ category: 'holding', amount: '1', note: '' }, '1.00', ''), { category: 'holding', amount: '1.00', note: '' })

  const e = expense()
  const draft = draftOf(e)
  assert.deepEqual(draft, { category: 'rehab', amount: '2400', note: 'Roof' })
  assert.equal(updateBody(e, draft, '2400.00', 'Roof'), null, 'unchanged: nothing to send')
  assert.deepEqual(updateBody(e, { ...draft, category: 'holding' }, '2400.00', 'Roof'), { expected_version: 3, category: 'holding' })
  assert.deepEqual(updateBody(e, draft, '2600.00', ''), { expected_version: 3, amount: '2600.00', note: '' })
})

test('failures: conflicts and a deal that is no longer current reload the lead; field errors go to the form; nothing is silent', () => {
  const conflict = classifyExpenseFailure(new ApiError('Changed.', 409, { code: 'expense_version_conflict', currentVersion: 4 }))
  assert.equal(conflict.reload, true)
  assert.match(conflict.message, /changed by someone else/)
  const notCurrent = classifyExpenseFailure(new ApiError('Not current.', 409, { code: 'deal_not_current' }))
  assert.equal(notCurrent.reload, true)
  assert.match(notCurrent.message, /no longer the lead’s current deal/)
  assert.equal(classifyExpenseFailure(new ApiError('Gone.', 404, { code: 'expense_not_found' })).reload, true)
  assert.equal(classifyExpenseFailure(new ApiError('Gone.', 404, { code: 'deal_not_found' })).reload, true)
  const denied = classifyExpenseFailure(new ApiError('No.', 403, { code: 'not_authorized' }))
  assert.deepEqual([denied.reload, /permission/.test(denied.message)], [false, true])
  const invalid = classifyExpenseFailure(new ApiError('Invalid.', 400, { code: 'invalid_request', fields: { amount: ['Too many digits.'] } }))
  assert.deepEqual(invalid, { message: 'Check the highlighted fields.', reload: false, fields: { category: undefined, amount: 'Too many digits.', note: undefined } })
  assert.deepEqual(classifyExpenseFailure(new ApiError('Unknown category.', 400, { code: 'expense_invalid' })), { message: 'Unknown category.', reload: false })
  const offline = classifyExpenseFailure(new TypeError('fetch failed'))
  assert.equal(offline.reload, false)
  assert.match(offline.message, /reach the server/)
})

test('a write answer becomes that lead\'s cached detail (no second read) and marks the company\'s board views stale; a reload is exactly that lead', async () => {
  const client = new QueryClient()
  const other = ['lead', CID, 'other']
  client.setQueryData(leadKeys.detail(CID, LID), { id: LID, version: 5 })
  client.setQueryData(other, { id: 'other' })
  client.setQueryData(boardKeys.view(CID, 'b1'), { columns: [] })
  client.setQueryData(boardKeys.view('another-company', 'b1'), { columns: [] })
  applyLeadWrite(client, CID, LID, { id: LID, version: 6 })
  assert.deepEqual(client.getQueryData(leadKeys.detail(CID, LID)), { id: LID, version: 6 })
  assert.equal(client.getQueryState(leadKeys.detail(CID, LID)).isInvalidated, false, 'the answer is current')
  assert.equal(client.getQueryState(boardKeys.view(CID, 'b1')).isInvalidated, true)
  assert.equal(client.getQueryState(boardKeys.view('another-company', 'b1')).isInvalidated, false)
  await reloadLead(client, CID, LID)
  assert.equal(client.getQueryState(leadKeys.detail(CID, LID)).isInvalidated, true)
  assert.equal(client.getQueryState(other).isInvalidated, false, 'no other lead')
})
