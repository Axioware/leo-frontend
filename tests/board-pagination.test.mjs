// D2.1c Load more state: per-column paging, cursor progression, de-duplication, failures and
// retries, cancellation, and snapshot isolation (old board / filters / overview answers dropped).
// Run: npm run test:board
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  canLoadMore, columnCards, columnsFor, emptyBoardPaging, initialPaging, isCancelled, pageCancelled, pageErrorOf, pageFailed, pageLoaded,
  pageStarted, pagingGeneration, pagingOf, remainingCount, updateColumn,
} from '../src/lib/board-pagination.ts'
import { ApiError } from '../src/services/api/errors.ts'

const c = (id) => ({ id })
const ids = (cards) => cards.map((x) => x.id)
const column = (n, cursor) => ({ cards: Array.from({ length: n }, (_, i) => c(`o${i + 1}`)), nextCursor: cursor })

test('a column starts from the overview: its cursor, nothing extra, idle', () => {
  assert.deepEqual(initialPaging(column(50, 'p1')), { extra: [], cursor: 'p1', loading: false, error: null })
  assert.equal(canLoadMore(initialPaging(column(50, 'p1'))), true)
  assert.equal(canLoadMore(initialPaging(column(3, null))), false, 'null cursor: the last page')
  assert.deepEqual(pagingOf(column(1, 'x'), undefined), initialPaging(column(1, 'x')))
})

test('pages append in server order and the cursor moves on, page after page, until null', () => {
  const col = column(50, 'p1')
  let p = initialPaging(col)
  p = pageStarted(p)
  assert.equal(p.loading, true)
  assert.equal(canLoadMore(p), false, 'no second request while one is in flight')
  p = pageLoaded(col, p, [c('a51'), c('a52')], 'p2')
  assert.deepEqual([ids(p.extra), p.cursor, p.loading], [['a51', 'a52'], 'p2', false])
  p = pageLoaded(col, pageStarted(p), [c('a53')], null)
  assert.deepEqual(ids(columnCards(col, p)).slice(48), ['o49', 'o50', 'a51', 'a52', 'a53'], 'overview first, then pages, never re-sorted')
  assert.equal(p.cursor, null)
  assert.equal(canLoadMore(p), false, 'Load more disappears after the final page')
})

test('cards already shown are never appended twice', () => {
  const col = column(2, 'p1') // o1, o2
  let p = pageLoaded(col, pageStarted(initialPaging(col)), [c('o2'), c('n1'), c('n1'), c('n2')], 'p2')
  assert.deepEqual(ids(columnCards(col, p)), ['o1', 'o2', 'n1', 'n2'])
  p = pageLoaded(col, pageStarted(p), [c('n2'), c('n3')], null)
  assert.deepEqual(ids(columnCards(col, p)), ['o1', 'o2', 'n1', 'n2', 'n3'])
})

test('an empty page that still has a cursor keeps Load more available', () => {
  const col = column(50, 'p1')
  const p = pageLoaded(col, pageStarted(initialPaging(col)), [], 'p2')
  assert.deepEqual([p.extra, p.cursor, canLoadMore(p)], [[], 'p2', true])
})

test('a failure keeps the same cursor for the retry and appends nothing', () => {
  const col = column(50, 'p1')
  let p = pageLoaded(col, pageStarted(initialPaging(col)), [c('a51')], 'p2')
  p = pageFailed(pageStarted(p), { message: 'The server is busy.', reloadBoard: false })
  assert.deepEqual([ids(p.extra), p.cursor, p.loading, p.error], [['a51'], 'p2', false, { message: 'The server is busy.', reloadBoard: false }])
  assert.equal(canLoadMore(p), true, 'never left permanently disabled')
  p = pageStarted(p)
  assert.equal(p.error, null, 'a retry clears the error')
})

test('a cancelled request goes back to idle with no error and the same cursor', () => {
  const col = column(50, 'p1')
  const p = pageCancelled(pageStarted(initialPaging(col)))
  assert.deepEqual(p, { extra: [], cursor: 'p1', loading: false, error: null })
  assert.equal(isCancelled(new ApiError('The request was cancelled.', 0, { code: 'aborted' })), true)
  assert.equal(isCancelled(Object.assign(new Error('x'), { name: 'AbortError' })), true)
  assert.equal(isCancelled(new ApiError('boom', 500)), false)
})

test('page errors: a refused cursor asks for a board reload; others retry; no permission internals', () => {
  assert.deepEqual(pageErrorOf(new ApiError('The cursor is not valid for this column and these filters. Reload the column.', 400, { code: 'invalid_cursor' })), { message: 'This column has changed since it was loaded.', reloadBoard: true })
  assert.deepEqual(pageErrorOf(new ApiError('The server is busy.', 503)), { message: 'The server is busy.', reloadBoard: false })
  assert.deepEqual(pageErrorOf(new ApiError('You do not have permission: leads.view', 403, { code: 'permission_denied' })), { message: "You don't have access to these cards.", reloadBoard: false })
  assert.deepEqual(pageErrorOf(new Error('')), { message: "More cards couldn't be loaded.", reloadBoard: false })
})

test('remaining comes from the server count, never below zero', () => {
  assert.equal(remainingCount(120, 50), 70)
  assert.equal(remainingCount(120, 120), 0)
  assert.equal(remainingCount(10, 12), 0, 'a stale count after new leads arrived')
})

test('columns page independently within one snapshot', () => {
  const a = column(50, 'pa1')
  const b = column(50, 'pb1')
  const gen = pagingGeneration('co', 'board', '', 1000)
  let s = updateColumn(emptyBoardPaging, gen, 'A', a, pageStarted, true)
  s = updateColumn(s, gen, 'A', a, (p) => pageLoaded(a, p, [c('a51')], 'pa2'))
  assert.deepEqual(columnsFor(s, gen).A.cursor, 'pa2')
  assert.equal(columnsFor(s, gen).B, undefined, 'B untouched')
  s = updateColumn(s, gen, 'B', b, pageStarted, true)
  assert.equal(columnsFor(s, gen).A.cursor, 'pa2', 'starting B keeps A')
  assert.equal(columnsFor(s, gen).B.loading, true)
  assert.equal(columnsFor(s, gen).A.loading, false)
})

test('an answer for an old snapshot is dropped; a new snapshot starts from the overview', () => {
  const col = column(50, 'p1')
  const oldGen = pagingGeneration('co', 'board-A', '', 1000)
  const newGen = pagingGeneration('co', 'board-B', '', 2000)
  let s = updateColumn(emptyBoardPaging, oldGen, 'X', col, pageStarted, true)
  s = updateColumn(s, newGen, 'Y', col, pageStarted, true) // the user moved on and loads on board B
  const after = updateColumn(s, oldGen, 'X', col, (p) => pageLoaded(col, p, [c('stale')], 'p2'))
  assert.equal(after, s, 'the late answer from board A changes nothing')
  assert.deepEqual(columnsFor(after, oldGen), {}, 'board A shows nothing loaded')
  assert.equal(columnsFor(after, newGen).X, undefined, 'and nothing lands on board B')
})

test('the snapshot identity covers company, board, filters and the overview fetch', () => {
  const base = pagingGeneration('co', 'b', '', 1)
  assert.notEqual(base, pagingGeneration('co2', 'b', '', 1))
  assert.notEqual(base, pagingGeneration('co', 'b2', '', 1))
  assert.notEqual(base, pagingGeneration('co', 'b', '?q=x', 1), 'new filters (D2.1d) start over')
  assert.notEqual(base, pagingGeneration('co', 'b', '', 2), 'a reloaded overview starts over')
  assert.equal(base, pagingGeneration('co', 'b', '', 1))
  assert.notEqual(pagingGeneration('a|b', 'c', '', 1), pagingGeneration('a', 'b|c', '', 1), 'no ambiguous joins')
})
