// D2.4a-1: the API Lead Detail's Team notes: paths, bodies, the 204 delete, page following and
// merging, the pinned strip, who may add / pin / edit / delete, the text check and failures.
// Run: npm run test:board   (Node 24 loads the real TypeScript modules by stripping their types)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ApiError } from '../src/services/api/errors.ts'
import { addNote, deleteNote, fetchNotesPage, nextNotesPath, notePath, notesPath, updateNote } from '../src/services/api/notes.ts'
import {
  NOTE_MAX, canAddNotes, canPinNotes, canRewriteNote, checkNoteBody, classifyNoteFailure, isInvalidPage, markInvalidPage, mergeNotePages, noteAuthorLabel, splitPinned,
} from '../src/lib/lead-notes.ts'
import { leadKeys } from '../src/lib/lead-detail.ts'

const CID = '11111111-1111-4111-8111-111111111111'
const LID = '44444444-4444-4444-8444-444444444444'
const NID = '77777777-7777-4777-8777-777777777777'
const BASE_URL = 'https://api.example.com'
const NOTES = `/companies/${CID}/leads/${LID}/notes/`
const note = (id, over = {}) => ({ id, body: `Note ${id}`, pinned: false, author: { membership_id: 'm-1', name: 'Ava Test' }, created_at: '2026-12-30T10:00:00Z', updated_at: '2026-12-30T10:00:00Z', ...over })
const page = (results, next = null) => ({ count: results.length, next, previous: null, results })
const recorder = (answer) => {
  const calls = []
  return { calls, fn: async (...args) => { calls.push(args); return answer } }
}

test('paths: .../leads/{lead}/notes/[{note}/], ids encoded; the query key is the lead\'s, under its company', () => {
  assert.equal(notesPath(CID, LID), NOTES)
  assert.equal(notePath(CID, LID, NID), `${NOTES}${NID}/`)
  assert.equal(notePath('a/b', 'c d', 'e?f'), '/companies/a%2Fb/leads/c%20d/notes/e%3Ff/')
  assert.deepEqual(leadKeys.notes(CID, LID), ['lead', CID, LID, 'notes'])
  assert.notDeepEqual(leadKeys.notes(CID, LID), leadKeys.detail(CID, LID), 'never the lead detail key')
})

test('fetchNotesPage: the first page from the notes path, a later one from the path given; a malformed answer is refused', async () => {
  const get = recorder(page([note('a')]))
  await fetchNotesPage(get.fn, CID, LID, null, 'SIG')
  await fetchNotesPage(get.fn, CID, LID, `${NOTES}?page=2`)
  assert.deepEqual(get.calls, [[NOTES, 'SIG'], [`${NOTES}?page=2`, undefined]])
  await assert.rejects(fetchNotesPage(recorder({ detail: 'x' }).fn, CID, LID, null), (e) => e instanceof ApiError && e.code === 'unexpected_answer')
  await assert.rejects(fetchNotesPage(recorder(null).fn, CID, LID, null), (e) => e.code === 'unexpected_answer')
})

test('nextNotesPath takes only the page number from the link, ignoring its origin, and rebuilds this lead\'s path', () => {
  const link = (origin, path, query) => `${origin}${path}${query}`
  const API_NOTES = `/api/v1${NOTES}`
  assert.equal(nextNotesPath(CID, LID, page([], null)), null)
  assert.equal(nextNotesPath(CID, LID, page([], '')), null)
  assert.equal(nextNotesPath(CID, LID, page([], link(BASE_URL, API_NOTES, '?page=2'))), `${NOTES}?page=2`)
  // A reverse proxy rewrote the Host: a different origin, the right path -> followed on OUR base (the path has no origin).
  assert.equal(nextNotesPath(CID, LID, page([], link('http://127.0.0.1:8765', API_NOTES, '?page=3'))), `${NOTES}?page=3`)
  assert.equal(nextNotesPath(CID, LID, page([], link('https://evil.example', API_NOTES, '?page=4'))), `${NOTES}?page=4`, 'the origin is never used: only the page number')
  assert.equal(nextNotesPath(CID, LID, page([], `${API_NOTES}?page=5`)), `${NOTES}?page=5`, 'a relative link')
  assert.equal(nextNotesPath(CID, LID, page([], link(BASE_URL, API_NOTES, '?format=json&page=2'))), `${NOTES}?page=2`, 'other parameters are dropped')
  const OTHER = '99999999-9999-4999-8999-999999999999'
  const refused = [
    link(BASE_URL, `/api/v1/companies/${CID}/leads/${OTHER}/notes/`, '?page=2'),            // another lead
    link(BASE_URL, `/api/v1/companies/${OTHER}/leads/${LID}/notes/`, '?page=2'),            // another company
    link(BASE_URL, `/api/v1/companies/${CID}/leads/${LID}/notes/x/`, '?page=2'),            // a sub-path
    link(BASE_URL, `/api/v1/companies/${CID}/leads/${LID}/activity/`, '?page=2'),           // another endpoint
    link(BASE_URL, `/other/api/v1/companies/${CID}/leads/${LID}/notes/`, '?page=2'),        // a prefix
    link(BASE_URL, `/api/v1/companies/${CID}/leads/${LID}/notes`, '?page=2'),               // no trailing slash
    link(BASE_URL, API_NOTES, ''), link(BASE_URL, API_NOTES, '?page='), link(BASE_URL, API_NOTES, '?page=0'),
    link(BASE_URL, API_NOTES, '?page=-1'), link(BASE_URL, API_NOTES, '?page=2.5'), link(BASE_URL, API_NOTES, '?page=abc'),
    link(BASE_URL, API_NOTES, '?page=02'), link(BASE_URL, API_NOTES, '?page=2&page=3'), link(BASE_URL, API_NOTES, '?page=9999999999'),
    'http://[bad', 42,
  ]
  for (const bad of refused) {
    assert.throws(() => nextNotesPath(CID, LID, page([], bad)), (e) => e instanceof ApiError && e.code === 'unexpected_answer', String(bad))
  }
})

test('addNote sends body (and pinned only when given); updateNote only the keys given; deleteNote resolves on the 204', async () => {
  const post = recorder(note(NID))
  assert.deepEqual(await addNote(post.fn, CID, LID, { body: 'Call back Tuesday' }), note(NID))
  await addNote(post.fn, CID, LID, { body: 'Pinned one', pinned: true })
  assert.deepEqual(post.calls, [[NOTES, { body: 'Call back Tuesday' }], [NOTES, { body: 'Pinned one', pinned: true }]])
  const patch = recorder(note(NID))
  await updateNote(patch.fn, CID, LID, NID, { body: 'New text' })
  await updateNote(patch.fn, CID, LID, NID, { pinned: false })
  await updateNote(patch.fn, CID, LID, NID, { body: 'Both', pinned: true })
  assert.deepEqual(patch.calls.map((c) => c[1]), [{ body: 'New text' }, { pinned: false }, { body: 'Both', pinned: true }])
  assert.ok(patch.calls.every((c) => c[0] === `${NOTES}${NID}/`))
  const del = recorder(undefined)
  assert.equal(await deleteNote(del.fn, CID, LID, NID), undefined)
  assert.deepEqual(del.calls, [[`${NOTES}${NID}/`]])
})

test('checkNoteBody: trimmed, 1 to 10,000 characters', () => {
  assert.deepEqual(checkNoteBody('  Seller wants 30 days \n'), { ok: true, body: 'Seller wants 30 days' })
  assert.deepEqual(checkNoteBody('Line one\nLine two'), { ok: true, body: 'Line one\nLine two' }, 'line breaks kept')
  assert.equal(checkNoteBody('').ok, false)
  assert.equal(checkNoteBody(' \n\t ').ok, false)
  assert.deepEqual(checkNoteBody('x'), { ok: true, body: 'x' })
  assert.equal(checkNoteBody('x'.repeat(NOTE_MAX)).ok, true)
  assert.equal(checkNoteBody(`  ${'x'.repeat(NOTE_MAX)}  `).ok, true, 'the limit is after trimming')
  const over = checkNoteBody('x'.repeat(NOTE_MAX + 1))
  assert.equal(over.ok, false)
  assert.match(over.error, /10,000/)
})

test('who may: add and pin need leads.edit; edit / delete need leads.edit and the author or an Admin', () => {
  const mine = note('a', { author: { membership_id: 'm-1', name: 'Ava' } })
  const theirs = note('b', { author: { membership_id: 'm-2', name: 'Ben' } })
  const system = note('c', { author: null })
  const author = { membershipId: 'm-1', isAdmin: false, canEdit: true }
  const admin = { membershipId: 'm-9', isAdmin: true, canEdit: true }
  const reader = { membershipId: 'm-1', isAdmin: false, canEdit: false }
  const adminWithoutEdit = { membershipId: 'm-9', isAdmin: true, canEdit: false }
  assert.deepEqual([author, admin, reader].map(canAddNotes), [true, true, false])
  assert.deepEqual([author, admin, reader].map(canPinNotes), [true, true, false])
  assert.deepEqual([mine, theirs, system].map((n) => canRewriteNote(n, author)), [true, false, false], 'only their own; a system note is not theirs')
  assert.deepEqual([mine, theirs, system].map((n) => canRewriteNote(n, admin)), [true, true, true])
  assert.deepEqual([mine, theirs].map((n) => canRewriteNote(n, reader)), [false, false], 'no leads.edit: not even their own')
  assert.equal(canRewriteNote(mine, adminWithoutEdit), false)
  assert.equal(canRewriteNote(mine, { membershipId: null, isAdmin: false, canEdit: true }), false)
})

test('author line: the member\'s name; "System" for a note with no author', () => {
  assert.equal(noteAuthorLabel(note('a')), 'Ava Test')
  assert.equal(noteAuthorLabel(note('a', { author: null })), 'System')
  assert.equal(noteAuthorLabel(note('a', { author: { membership_id: 'm-3', name: '  ' } })), 'Unnamed member')
})

test('pages are merged in order, each note once; pinned notes go to the strip only, both newest first as sent', () => {
  const merged = mergeNotePages([page([note('p1', { pinned: true }), note('a'), note('b')]), page([note('b'), note('c')])])
  assert.deepEqual(merged.map((n) => n.id), ['p1', 'a', 'b', 'c'], 'the note shifted onto page 2 by an insert appears once')
  const { pinned, others } = splitPinned([note('p1', { pinned: true }), note('a'), note('p2', { pinned: true }), note('b')])
  assert.deepEqual(pinned.map((n) => n.id), ['p1', 'p2'])
  assert.deepEqual(others.map((n) => n.id), ['a', 'b'])
  assert.deepEqual(mergeNotePages([]), [])
})

test('invalid page: only a LATER page\'s code-less 404 is marked; page one\'s stays an ordinary failure (no reload loop)', () => {
  const codeless = new ApiError('Invalid page.', 404)
  assert.equal(markInvalidPage(codeless, false), codeless, 'page one: unchanged')
  assert.equal(isInvalidPage(markInvalidPage(codeless, false)), false)
  assert.equal(isInvalidPage(markInvalidPage(codeless, true)), true, 'a later page: past the end')
  const coded = new ApiError('No such lead.', 404, { code: 'lead_not_found' })
  assert.equal(markInvalidPage(coded, true), coded, 'a coded 404 is never re-labelled')
  assert.equal(isInvalidPage(markInvalidPage(new ApiError('Nope', 500), true)), false)
  assert.equal(isInvalidPage(new TypeError('Failed to fetch')), false)
  assert.equal(classifyNoteFailure(codeless).reload, false, 'unmarked: no automatic reload')
  assert.equal(classifyNoteFailure(markInvalidPage(codeless, true)).reload, true)
})

test('classifyNoteFailure: every backend code, field errors, 403s, network; only a vanished note or stale pages reload', () => {
  const c = (code, status, extra = {}) => classifyNoteFailure(new ApiError('server says', status, { code, ...extra }))
  assert.deepEqual(c('not_note_author', 403), { message: 'Only the note’s author or an Admin can change or delete it.', reload: false })
  assert.equal(c('note_not_found', 404).reload, true)
  assert.match(c('note_not_found', 404).message, /no longer exists/)
  assert.deepEqual(c('lead_not_found', 404), { message: 'This lead no longer exists or isn’t available to you.', reload: false })
  assert.equal(c('not_authorized', 403).reload, false)
  assert.match(c('not_authorized', 403).message, /permission/)
  assert.match(c(undefined, 403).message, /permission/, 'the standard permission failure')
  assert.deepEqual(c('invalid_request', 400, { fields: { body: ['Ensure this field has no more than 10000 characters.'] } }),
    { message: 'Ensure this field has no more than 10000 characters.', reload: false, field: 'Ensure this field has no more than 10000 characters.' })
  assert.deepEqual(c('unknown_field', 400), { message: 'server says', reload: false })
  const net = classifyNoteFailure(new TypeError('Failed to fetch'))
  assert.equal(net.reload, false)
  assert.match(net.message, /reach the server/)
  assert.equal(c(undefined, 500).reload, false)
  assert.equal('version' in note('a'), false, 'notes carry no version: there is nothing to conflict on')
})
