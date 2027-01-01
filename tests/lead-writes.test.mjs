// Writes to one lead that answer the full lead detail (tags, expenses, Acquisitions, Dispositions):
// an in-order answer becomes the cached lead (never undoing a higher version); overlapping writes are
// not ordered by their answers, the lead is read again once the last has finished.
// Run: npm run test:board   (Node 24 loads the real TypeScript modules by stripping their types)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { beginLeadWrite, newerLead } from '../src/lib/lead-writes.ts'
import { leadKeys } from '../src/lib/lead-detail.ts'
import { boardKeys } from '../src/lib/board-view.ts'

const CID = '11111111-1111-4111-8111-111111111111'
const CID2 = '22222222-2222-4222-8222-222222222222'
const LID = '44444444-4444-4444-8444-444444444444'
const LID2 = '55555555-5555-4555-8555-555555555555'
const lead = (version, extra = {}, id = LID) => ({ id, number: 7, version, tags: [], ...extra })

/** A stand-in for the QueryClient: one cached detail per key, and a record of what was done. */
function fakeClient(cached = lead(5)) {
  const data = new Map([[JSON.stringify(leadKeys.detail(CID, LID)), cached]])
  return {
    data,
    fetching: 0,
    sets: [],
    invalidated: [],
    lead(cid = CID, lid = LID) { return data.get(JSON.stringify(leadKeys.detail(cid, lid))) },
    setQueryData(key, updater) { this.sets.push(key); const k = JSON.stringify(key); data.set(k, updater(data.get(k))) },
    invalidateQueries: async function (filters) { this.invalidated.push(filters) },
    isFetching() { return this.fetching },
  }
}
const detail = (cid = CID, lid = LID) => ({ queryKey: leadKeys.detail(cid, lid), exact: true })
const views = (cid = CID) => ({ queryKey: boardKeys.views(cid) })

test('newerLead: the answer, unless the cache already holds a higher version of the same lead', () => {
  assert.equal(newerLead(undefined, lead(6)).version, 6)
  assert.equal(newerLead(lead(5), lead(6)).version, 6)
  assert.equal(newerLead(lead(6), lead(6, { tags: [{ id: 't', name: 'x' }] })).tags.length, 1, 'same version: the answer (expense writes keep the version)')
  assert.equal(newerLead(lead(8), lead(6)).version, 8, 'a late answer never undoes a newer lead')
  assert.equal(newerLead(lead(8, {}, LID2), lead(6)).id, LID, 'another lead in the cache is not compared')
})

test('a write alone: its answer becomes the cached lead at once, with no second read; board views go stale', () => {
  const client = fakeClient()
  const w = beginLeadWrite(client, CID, LID)
  w.answered(lead(5, { expenses_total: '100.00' }))
  assert.equal(client.lead().expenses_total, '100.00', 'same version (an expense write): the answer still replaces the cache')
  assert.deepEqual(client.invalidated, [views()], 'no read of the lead; only that company\'s board views')
})

test('sequential writes: each answer applied in turn, no reads of the lead', () => {
  const client = fakeClient()
  beginLeadWrite(client, CID, LID).answered(lead(6, { tags: [{ id: 't', name: 'x' }] }))
  beginLeadWrite(client, CID, LID).answered(lead(6, { tags: [{ id: 't', name: 'x' }], expenses_total: '5.00' }))
  assert.equal(client.lead().expenses_total, '5.00')
  assert.equal(client.invalidated.filter((f) => f.exact).length, 0)
})

test('a write alone never undoes a higher cached version (a move answered in between)', () => {
  const client = fakeClient(lead(9))
  beginLeadWrite(client, CID, LID).answered(lead(7))
  assert.equal(client.lead().version, 9)
})

test('a read of the lead in flight during an in-order answer is replaced by a fresh read', () => {
  const client = fakeClient()
  client.fetching = 1
  beginLeadWrite(client, CID, LID).answered(lead(6))
  assert.equal(client.lead().version, 6, 'the answer is shown at once')
  assert.deepEqual(client.invalidated, [detail(), views()], 'the possibly stale read is redone')
})

for (const [name, order] of [['first answered first', [0, 1]], ['answers reversed', [1, 0]]]) {
  test(`overlapping writes (${name}): no answer is used; the lead is read once, after the last has finished`, () => {
    const client = fakeClient()
    const writes = [beginLeadWrite(client, CID, LID), beginLeadWrite(client, CID, LID)]
    const answers = [lead(6, { tags: [{ id: 't', name: 'x' }] }), lead(5, { expenses_total: '100.00' })]
    writes[order[0]].answered(answers[order[0]])
    assert.equal(client.sets.length, 0, 'the first answer is not applied')
    assert.deepEqual(client.invalidated, [], 'nothing read while a write is still in flight')
    writes[order[1]].answered(answers[order[1]])
    assert.equal(client.sets.length, 0, 'nor the second')
    assert.deepEqual(client.invalidated, [detail(), views()], 'one read of the lead: the server decides')
    assert.equal(client.lead().version, 5, 'the cache is untouched until that read answers')
  })
}

test('overlap with a failure: the failed write still finishes the group; a later write alone is in order again', () => {
  const client = fakeClient()
  const a = beginLeadWrite(client, CID, LID)
  const b = beginLeadWrite(client, CID, LID)
  b.abandoned()
  assert.deepEqual(client.invalidated, [])
  a.answered(lead(6))
  assert.equal(client.sets.length, 0)
  assert.deepEqual(client.invalidated, [detail(), views()])

  client.invalidated.length = 0
  beginLeadWrite(client, CID, LID).answered(lead(7))
  assert.equal(client.lead().version, 7, 'the overlap is forgotten once every write has finished')
  assert.deepEqual(client.invalidated, [views()])
})

test('a handle finishes once; a second answered/abandoned is ignored', () => {
  const client = fakeClient()
  const a = beginLeadWrite(client, CID, LID)
  a.abandoned()
  a.abandoned()
  a.answered(lead(6))
  const b = beginLeadWrite(client, CID, LID)
  b.answered(lead(6))
  assert.equal(client.lead().version, 6, 'b ran alone: a extra finish did not make the count negative or mark an overlap')
  assert.deepEqual(client.invalidated, [views()])
})

test('writes to another lead, another company or another client do not overlap', () => {
  const client = fakeClient()
  const other = fakeClient()
  const a = beginLeadWrite(client, CID, LID)
  const b = beginLeadWrite(client, CID, LID2)
  const c = beginLeadWrite(client, CID2, LID)
  const d = beginLeadWrite(other, CID, LID)
  b.answered(lead(3, {}, LID2))
  c.answered(lead(4))
  d.answered(lead(8))
  a.answered(lead(6))
  assert.equal(client.lead().version, 6)
  assert.equal(client.lead(CID, LID2).version, 3)
  assert.equal(client.lead(CID2, LID).version, 4)
  assert.equal(other.lead().version, 8)
  assert.equal(client.invalidated.filter((f) => f.exact).length, 0, 'no reconciliation read anywhere')
})
