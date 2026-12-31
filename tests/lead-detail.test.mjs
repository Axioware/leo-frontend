// D1a-1 Lead Detail: the query key, failure classification, retry rule and presentation helpers over
// the LeadDetail payload (LeadDetailSerializer), as src/types/api/lead.ts documents it.
// Run: npm run test:board   (Node 24 loads the real TypeScript modules by stripping their types)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { QueryClient } from '@tanstack/query-core'
import { fetchLead, leadPath } from '../src/services/api/leads.ts'
import { ApiError } from '../src/services/api/errors.ts'
import {
  MONEY_FIELDS, addressLine, invalidateLeadAfterMove, classifyLeadFailure, keyLabel, leadKeys, leadTitle, orderedContacts, orderedPoints, personName, primaryContact,
  primaryProperty, shouldRetryLeadRead, temperatureLabel,
} from '../src/lib/lead-detail.ts'

const CID = '11111111-1111-4111-8111-111111111111'
const LID = '44444444-4444-4444-8444-444444444444'

const point = (id, kind, value, over = {}) => ({ id, kind, value, label: '', is_primary: false, do_not_disturb: false, ...over })
const person = (over = {}) => ({ id: 'p1', version: 1, kind: 'person', first_name: 'Jane', last_name: 'Doe', company_name: '', notes: '', points: [], ...over })
const link = (id, position, over = {}) => ({ id, role: 'seller', side: '', label: '', is_primary: false, position, contact: person({ id: `p-${id}` }), ...over })
const prop = (id, over = {}, linkOver = {}) => ({ id: `lp-${id}`, is_primary: false, ...linkOver, property: { id, street_address: '12 Oak St', city: 'Austin', state: 'TX', postal_code: '78701', ...over } })

test('fetchLead reads GET /companies/{cid}/leads/{id}/ with the signal (the route and context ids, encoded)', async () => {
  const calls = []
  const get = async (path, signal) => { calls.push([path, signal]); return { id: LID } }
  const signal = new AbortController().signal
  await fetchLead(get, CID, LID, signal)
  assert.deepEqual(calls, [[`/companies/${CID}/leads/${LID}/`, signal]])
  assert.equal(leadPath('a/b', '../x'), '/companies/a%2Fb/leads/..%2Fx/', 'a route id can never change the path')
})

test('lead query keys isolate companies and leads', () => {
  assert.deepEqual(leadKeys.detail(CID, LID), ['lead', CID, LID])
  assert.deepEqual(leadKeys.detail(CID, LID).slice(0, 2), leadKeys.all(CID))
  assert.notDeepEqual(leadKeys.detail('c1', LID), leadKeys.detail('c2', LID))
})

test('failures: 404 not found, 403 no access, 401 session ended; network and 5xx generic; other refusals keep the server detail', () => {
  assert.deepEqual(classifyLeadFailure(new ApiError('No such lead.', 404, { code: 'lead_not_found' })), { kind: 'notFound' })
  assert.deepEqual(classifyLeadFailure(new ApiError('Not found.', 404, { code: 'not_found' })), { kind: 'notFound' })
  assert.deepEqual(classifyLeadFailure(new ApiError('You do not have permission: leads.view', 403)), { kind: 'noAccess' })
  assert.deepEqual(classifyLeadFailure(new ApiError('Your session has ended.', 401, { code: 'token_invalid' })), { kind: 'sessionEnded' })
  const generic = "The lead couldn't be loaded. Check your connection and try again."
  for (const e of [new ApiError("Can't reach the server.", 0), new ApiError('Internal error with a stack trace', 500), new ApiError('x', 503), new Error('x'), null]) {
    assert.deepEqual(classifyLeadFailure(e), { kind: 'error', message: generic }, String(e?.status))
  }
  assert.deepEqual(classifyLeadFailure(new ApiError('Request was throttled.', 429, { code: 'throttled' })), { kind: 'error', message: 'Request was throttled.' })
  assert.deepEqual(classifyLeadFailure(new ApiError('  ', 400)), { kind: 'error', message: generic })
})

test('only an unanswered request or a 5xx is retried, once', () => {
  assert.equal(shouldRetryLeadRead(0, new ApiError('x', 0)), true)
  assert.equal(shouldRetryLeadRead(0, new ApiError('x', 502)), true)
  assert.equal(shouldRetryLeadRead(1, new ApiError('x', 502)), false)
  for (const status of [400, 401, 403, 404, 429]) assert.equal(shouldRetryLeadRead(0, new ApiError('x', status)), false, String(status))
})

test('keyLabel: backend keys in sentence case, acronyms kept', () => {
  assert.equal(keyLabel('sales_rep'), 'Sales rep')
  assert.equal(keyLabel('tc'), 'TC')
  assert.equal(keyLabel('dispo_va'), 'Dispo VA')
  assert.equal(keyLabel('hot'), 'Hot')
  assert.equal(keyLabel(''), '')
})

test('personName: first and last name, else the company name, else null', () => {
  assert.equal(personName(person()), 'Jane Doe')
  assert.equal(personName(person({ first_name: ' ', last_name: 'Doe' })), 'Doe')
  assert.equal(personName(person({ first_name: '', last_name: '', company_name: 'Acme LLC' })), 'Acme LLC')
  assert.equal(personName(person({ first_name: '', last_name: '', company_name: '' })), null)
})

test('contacts keep the server position order; points list phones then emails, primary first', () => {
  const a = link('a', 2), b = link('b', 0), c = link('c', 1, { is_primary: true })
  assert.deepEqual(orderedContacts([a, b, c]).map((x) => x.id), ['b', 'c', 'a'])
  assert.deepEqual(orderedContacts([link('x', 0), link('y', 0, { is_primary: true })]).map((x) => x.id), ['y', 'x'], 'primary first on a tie')
  const pts = [point('e1', 'email', 'a@x.com'), point('p1', 'phone', '1'), point('e2', 'email', 'b@x.com', { is_primary: true }), point('p2', 'phone', '2', { is_primary: true })]
  assert.deepEqual(orderedPoints(pts).map((p) => p.id), ['p2', 'p1', 'e2', 'e1'])
})

test('addresses on one line from the typed address fields only; empty parts skipped', () => {
  assert.equal(addressLine(prop('1').property), '12 Oak St, Austin, TX 78701')
  assert.equal(addressLine(prop('1', { city: '', postal_code: '' }).property), '12 Oak St, TX')
  assert.equal(addressLine(prop('1', { street_address: '', city: '', state: '', postal_code: '' }).property), null)
})

test('title: the primary property address, else the primary contact, else "Lead #N"', () => {
  const lead = { number: 1042, properties: [prop('1', { street_address: '1 First St' }), prop('2', { street_address: '2 Main St' }, { is_primary: true })], contacts: [link('a', 0)] }
  assert.equal(primaryProperty(lead).property.id, '2')
  assert.equal(leadTitle(lead), '2 Main St, Austin, TX 78701')
  assert.equal(leadTitle({ ...lead, properties: [] }), 'Jane Doe')
  assert.equal(primaryContact({ contacts: [link('a', 1), link('b', 0)] }).id, 'b', 'no primary: the first in order')
  assert.equal(leadTitle({ number: 7, properties: [], contacts: [] }), 'Lead #7')
})

test('money fields are exactly the LeadDetail money keys, in the backend order', () => {
  assert.deepEqual(MONEY_FIELDS.map(([k]) => k), ['asking_price', 'last_offer', 'arv', 'cash_mao', 'rehab_estimate', 'novation_mao', 'list_price'])
})

test('temperature label, or null when unset', () => {
  assert.equal(temperatureLabel('warm'), 'Warm')
  assert.equal(temperatureLabel(''), null)
})

test('M1 a confirmed move invalidates exactly that company\'s lead detail; other leads, companies and queries are untouched', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000 } } })
  const keys = {
    moved: leadKeys.detail('c1', 'L1'),
    otherLead: leadKeys.detail('c1', 'L2'),
    otherCompany: leadKeys.detail('c2', 'L1'),
    board: ['board', 'c1', 'view', 'b1'],
  }
  for (const key of Object.values(keys)) client.setQueryData(key, { cached: true })
  const stale = () => Object.fromEntries(Object.entries(keys).map(([name, key]) => [name, client.getQueryState(key).isInvalidated]))
  assert.deepEqual(stale(), { moved: false, otherLead: false, otherCompany: false, board: false }, 'all fresh within the 60 s window')
  await invalidateLeadAfterMove(client, 'c1', 'L1')
  assert.deepEqual(stale(), { moved: true, otherLead: false, otherCompany: false, board: false })
  assert.deepEqual(client.getQueryData(keys.moved), { cached: true }, 'marked stale, not rewritten: the next read replaces it')
  client.clear()
})
