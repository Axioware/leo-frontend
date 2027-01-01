// D2.4b-1: the API Lead Detail's tags: the PUT / DELETE paths, the answer check, colours, the
// picker's options and search and how failures are reported (the cache update: lead-writes.test.mjs).
// Run: npm run test:board   (Node 24 loads the real TypeScript modules by stripping their types)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ApiError } from '../src/services/api/errors.ts'
import { addLeadTag, checkLeadAnswer, leadTagPath, removeLeadTag } from '../src/services/api/lead-tags.ts'
import { classifyTagFailure, searchTags, tagColors, tagOptions } from '../src/lib/lead-tags.ts'

const CID = '11111111-1111-4111-8111-111111111111'
const LID = '44444444-4444-4444-8444-444444444444'
const TID = '99999999-9999-4999-8999-999999999999'
const tag = (id, name, color = '') => ({ id, name, color })
const lead = (version, tags = [], id = LID) => ({ id, number: 7, version, tags, board: { id: 'b', key: 'active_leads', name: 'Active Leads' } })
const recorder = (answer) => {
  const calls = []
  return { calls, fn: async (...args) => { calls.push(args); return typeof answer === 'function' ? answer() : answer } }
}

test('path: .../leads/{lead}/tags/{tag}/, ids encoded', () => {
  assert.equal(leadTagPath(CID, LID, TID), `/companies/${CID}/leads/${LID}/tags/${TID}/`)
  assert.equal(leadTagPath('a/b', 'c d', 'e?f'), '/companies/a%2Fb/leads/c%20d/tags/e%3Ff/')
})

test('add sends one PUT with no body; remove one DELETE; both resolve the lead detail', async () => {
  const answer = lead(6, [tag(TID, 'Vacant')])
  const put = recorder(answer)
  assert.equal(await addLeadTag(put.fn, CID, LID, TID), answer)
  assert.deepEqual(put.calls, [[`/companies/${CID}/leads/${LID}/tags/${TID}/`]], 'one call, path only (no body)')
  const del = recorder(lead(7))
  assert.equal((await removeLeadTag(del.fn, CID, LID, TID)).version, 7)
  assert.deepEqual(del.calls, [[`/companies/${CID}/leads/${LID}/tags/${TID}/`]])
})

test('a malformed answer is refused with unexpected_answer (never cached as the lead)', async () => {
  for (const bad of [null, undefined, 'ok', {}, lead(6, [], 'another-lead'), { ...lead(6), version: '6' }, { ...lead(6), version: 6.5 }, { ...lead(6), tags: null }, { ...lead(6), tags: [{ id: 1, name: 'x' }] }]) {
    await assert.rejects(addLeadTag(recorder(bad).fn, CID, LID, TID), (e) => e instanceof ApiError && e.code === 'unexpected_answer', JSON.stringify(bad))
  }
  assert.throws(() => checkLeadAnswer(lead(1), 'other'), (e) => e.code === 'unexpected_answer')
  assert.equal(checkLeadAnswer(lead(1), LID).version, 1)
})

test('a refusal from the server is passed on unchanged (nothing retried)', async () => {
  let n = 0
  const failing = async () => { n += 1; throw new ApiError('No such tag.', 404, { code: 'tag_not_found' }) }
  await assert.rejects(addLeadTag(failing, CID, LID, TID), (e) => e.code === 'tag_not_found')
  await assert.rejects(removeLeadTag(failing, CID, LID, TID), (e) => e.code === 'tag_not_found')
  assert.equal(n, 2, 'one request each')
})

test('colours: #rrggbb gives a tint and an outline; empty or anything else gives no colour', () => {
  assert.deepEqual(tagColors('#3b82f6'), { backgroundColor: '#3b82f61f', borderColor: '#3b82f6' })
  assert.deepEqual(tagColors('#ABCDEF'), { backgroundColor: '#ABCDEF1f', borderColor: '#ABCDEF' })
  for (const bad of ['', null, undefined, 'red', '#fff', '#12345g', 'url(x)', '#1234567', '#123456;color:red']) assert.equal(tagColors(bad), null, String(bad))
})

test('options: the company\'s tags by name (case ignored), plus a tag on the lead the list lacks, each once', () => {
  const catalogue = [{ ...tag('2', 'probate', '#a855f7'), usage_count: 3 }, tag('1', 'Motivated'), tag('3', 'Vacant')]
  const out = tagOptions(catalogue, [tag('1', 'Motivated'), tag('9', 'Absentee')])
  assert.deepEqual(out.map((t) => t.name), ['Absentee', 'Motivated', 'probate', 'Vacant'])
  assert.deepEqual(out.find((t) => t.id === '2'), tag('2', 'probate', '#a855f7'), 'only id, name, colour')
})

test('search: case-insensitive, anywhere in the name; blank matches all', () => {
  const tags = [tag('1', 'Motivated Seller'), tag('2', 'Probate'), tag('3', 'Vacant Lot')]
  assert.deepEqual(searchTags(tags, 'SELL').map((t) => t.id), ['1'])
  assert.deepEqual(searchTags(tags, 'at').map((t) => t.id), ['1', '2'])
  assert.deepEqual(searchTags(tags, '  lot ').map((t) => t.id), ['3'])
  assert.deepEqual(searchTags(tags, '').length, 3)
  assert.deepEqual(searchTags(tags, 'zzz'), [])
})

test('failures: each reported once, with what to read again; nothing retried', () => {
  const f = (status, code, detail = 'Server says no.') => classifyTagFailure(new ApiError(detail, status, code ? { code } : {}))
  assert.deepEqual(f(404, 'tag_not_found'), { message: 'This tag no longer exists.', reloadLead: true, reloadTags: true })
  assert.deepEqual(f(404, 'lead_not_found'), { message: 'This lead no longer exists or isn’t available to you.', reloadLead: true, reloadTags: false })
  assert.deepEqual(f(403, 'not_authorized'), { message: 'You don’t have permission to change tags on this lead.', reloadLead: false, reloadTags: false })
  assert.equal(f(403, 'company_suspended', 'This workspace is suspended.').message, 'This workspace is suspended.')
  assert.equal(f(403, null).reloadLead, false)
  assert.equal(f(0, null, 'Network down').reloadLead, true, 'a lost answer: read the lead to see what happened')
  assert.equal(f(0, 'unexpected_answer').reloadLead, true)
  assert.equal(f(503, null).reloadLead, true)
  assert.match(f(401, null).message, /session has ended/)
  assert.equal(f(400, 'invalid_request', 'Bad.').message, 'Bad.')
})
