// F0a session tests: token storage, refresh rotation, concurrent and stale 401s, retry limits,
// sign-out during a refresh, restore, copied tabs, workspace paging and choice, error parsing.
// Run: npm run test:auth   (Node 24 loads the real TypeScript modules by stripping their types)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSession, STORAGE_KEY } from '../src/services/api/session.ts'
import { ApiError, errorFromResponse, toApiError } from '../src/services/api/errors.ts'
import { apiPathFromUrl, apiUrl, normalizeBase, safeNextPath } from '../src/services/api/url.ts'
import { chooseWorkspace, fetchAllWorkspaces, isOpenable, isSuspended, SAVED_WORKSPACE_GONE, WORKSPACE_LIST_INCOMPLETE } from '../src/services/api/workspaces.ts'

const BASE = 'http://api.test'

// --- helpers ---------------------------------------------------------------------------------

function deferred() {
  let resolve
  const promise = new Promise((r) => { resolve = r })
  return { promise, resolve }
}

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial))
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, String(v)), removeItem: (k) => void map.delete(k), map }
}

/** In-memory stand-in for BroadcastChannel: messages reach every OTHER open channel. */
function channelHub() {
  const open = new Set()
  return () => {
    const listeners = new Set()
    const ch = {
      postMessage(m) { for (const other of open) if (other !== ch) queueMicrotask(() => other.listeners.forEach((l) => l({ data: m }))) },
      addEventListener(_t, l) { listeners.add(l) },
      removeEventListener(_t, l) { listeners.delete(l) },
      close() { open.delete(ch) },
      listeners,
    }
    open.add(ch)
    return ch
  }
}

const json = (status, body, headers = {}) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } })

/**
 * A fake backend that behaves like LEO's: refresh tokens rotate and a spent one is refused;
 * access tokens can be expired on demand. Records every call (path, auth header, body).
 */
function fakeBackend() {
  const s = {
    n: 0,
    access: new Set(),
    refresh: new Set(),
    revoked: [],
    calls: [],
    refreshGate: null, // a deferred: refresh answers only after it resolves
    thingGate: null,
    failRefresh: null, // 'network' | 401 | 500
    failLogout: null,
    alwaysReject: false,
    workspacesPages: null,
  }
  s.issue = () => {
    s.n += 1
    const pair = { access: `ACCESS-${s.n}`, refresh: `REFRESH-${s.n}` }
    s.access.add(pair.access)
    s.refresh.add(pair.refresh)
    return pair
  }
  s.expireAccess = () => s.access.clear()
  s.fetch = async (url, init) => {
    const path = url.replace(BASE, '')
    const auth = init.headers?.Authorization ?? null
    const body = init.body ? JSON.parse(init.body) : undefined
    s.calls.push({ path, auth, body, method: init.method })
    if (path === '/api/v1/auth/login/') {
      return body.password === 'right' ? json(200, s.issue()) : json(401, { detail: 'The email or password is incorrect.', code: 'invalid_credentials' })
    }
    if (path === '/api/v1/auth/refresh/') {
      if (s.refreshGate) await s.refreshGate.promise
      if (s.failRefresh === 'network') throw new TypeError('fetch failed')
      if (s.failRefresh === 500) return json(500, { detail: 'Server error.', code: 'error' })
      if (s.failRefresh === 401 || !s.refresh.has(body.refresh)) return json(401, { detail: 'Invalid token.', code: 'token_invalid' })
      s.refresh.delete(body.refresh) // spent: rotation
      return json(200, s.issue())
    }
    if (path === '/api/v1/auth/logout/') {
      if (s.failLogout === 'network') throw new TypeError('fetch failed')
      s.revoked.push(body.refresh)
      s.refresh.delete(body.refresh)
      return s.failLogout === 500 ? json(500, { detail: 'boom' }) : new Response(null, { status: 204 })
    }
    if (path.startsWith('/api/v1/auth/me/workspaces/')) {
      // Opaque cursors, not page numbers: the client must follow `next` as given.
      const cursor = new URL(url).searchParams.get('cursor')
      const index = cursor === null ? 0 : Number(atob(cursor))
      if (s.failPage === index) return json(500, { detail: 'Server error.', code: 'error' })
      const pages = s.workspacesPages
      const next = s.nextFor ? s.nextFor(index) : index + 1 < pages.length ? `${BASE}/api/v1/auth/me/workspaces/?cursor=${btoa(String(index + 1))}` : null
      return json(200, { count: pages.flat().length, next, previous: null, results: pages[index] })
    }
    if (path === '/api/v1/things/') {
      if (s.thingGate) { const gate = s.thingGate; s.thingGate = null; await gate.promise }
      const token = auth?.replace('Bearer ', '')
      if (s.alwaysReject || !s.access.has(token)) return json(401, { detail: 'Given token not valid for any token type', code: 'token_not_valid' })
      return json(200, { ok: true, token })
    }
    return json(404, { detail: 'Not found.', code: 'not_found' })
  }
  return s
}

function setup({ storage = memoryStorage(), channel = null, backend = fakeBackend() } = {}) {
  const ended = []
  const session = createSession({ baseUrl: BASE, fetch: backend.fetch, storage, channel, probeMs: 30 })
  session.onEnded((r) => ended.push(r))
  return { session, backend, storage, ended }
}

const saved = (storage) => JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null')
const refreshCalls = (backend) => backend.calls.filter((c) => c.path === '/api/v1/auth/refresh/')

// --- URL convention --------------------------------------------------------------------------

test('VITE_API_BASE_URL is an origin and /api/v1 is added exactly once', () => {
  assert.equal(normalizeBase(''), '')
  assert.equal(normalizeBase(undefined), '')
  assert.equal(normalizeBase(' http://localhost:8000/ '), 'http://localhost:8000')
  assert.equal(normalizeBase('http://localhost:8000/api/v1'), 'http://localhost:8000')
  assert.equal(normalizeBase('http://localhost:8000/api/v1/'), 'http://localhost:8000')
  assert.equal(apiUrl('http://localhost:8000', '/auth/me/'), 'http://localhost:8000/api/v1/auth/me/')
  assert.throws(() => apiUrl('http://x', 'auth/me/'))
  assert.throws(() => apiUrl('http://x', '/api/v1/auth/me/'))
})

test('the post-sign-in redirect only accepts same-site paths', () => {
  assert.equal(safeNextPath('/pipeline?view=table'), '/pipeline?view=table')
  for (const bad of [null, '', 'https://evil.test', '//evil.test', '/\\evil.test', 'pipeline', '/login', '/workspaces?next=/x']) {
    assert.equal(safeNextPath(bad), '/', String(bad))
  }
})

// --- sign-in and storage ---------------------------------------------------------------------

test('login keeps the access token in memory and the refresh token in sessionStorage', async () => {
  const { session, backend, storage } = setup()
  await session.login('a@b.c', 'right')
  const record = saved(storage)
  assert.equal(record.refresh, 'REFRESH-1')
  assert.equal(record.companyId, null)
  assert.ok(!JSON.stringify(record).includes('ACCESS'), 'no access token in storage')
  const result = await session.request('/things/')
  assert.equal(result.token, 'ACCESS-1')
  assert.equal(backend.calls.at(-1).auth, 'Bearer ACCESS-1')
})

test('a failed login stores nothing and keeps the server message and code', async () => {
  const { session, storage } = setup()
  await assert.rejects(session.login('a@b.c', 'wrong'), (e) => e instanceof ApiError && e.status === 401 && e.code === 'invalid_credentials')
  assert.equal(storage.getItem(STORAGE_KEY), null)
  assert.equal(session.isSignedIn(), false)
})

// --- refresh ---------------------------------------------------------------------------------

test('a 401 refreshes once, then the request is retried once with the new token', async () => {
  const { session, backend, storage } = setup()
  await session.login('a@b.c', 'right')
  backend.expireAccess()
  const result = await session.request('/things/')
  assert.equal(result.token, 'ACCESS-2')
  assert.equal(refreshCalls(backend).length, 1)
  assert.deepEqual(backend.calls.filter((c) => c.path === '/api/v1/things/').map((c) => c.auth), ['Bearer ACCESS-1', 'Bearer ACCESS-2'])
  assert.equal(saved(storage).refresh, 'REFRESH-2')
})

test('the rotated refresh token is in storage before the retried request is sent', async () => {
  const { session, backend, storage } = setup()
  await session.login('a@b.c', 'right')
  backend.expireAccess()
  const seen = []
  const original = backend.fetch
  backend.fetch = async (url, init) => {
    if (url.endsWith('/things/')) seen.push({ auth: init.headers.Authorization, stored: saved(storage)?.refresh })
    return original(url, init)
  }
  const s = createSession({ baseUrl: BASE, fetch: (u, i) => backend.fetch(u, i), storage, probeMs: 30 })
  await s.restore() // ACCESS-2 / REFRESH-2
  backend.expireAccess()
  await s.request('/things/')
  assert.deepEqual(seen, [
    { auth: 'Bearer ACCESS-2', stored: 'REFRESH-2' },
    { auth: 'Bearer ACCESS-3', stored: 'REFRESH-3' },
  ])
})

test('five simultaneous 401s cause exactly one refresh, and each request is retried once', async () => {
  const { session, backend } = setup()
  await session.login('a@b.c', 'right')
  backend.expireAccess()
  backend.refreshGate = deferred()
  const all = Promise.all(Array.from({ length: 5 }, () => session.request('/things/')))
  await new Promise((r) => setTimeout(r, 10))
  backend.refreshGate.resolve()
  const results = await all
  assert.equal(refreshCalls(backend).length, 1)
  assert.ok(results.every((r) => r.token === 'ACCESS-2'))
  const thingCalls = backend.calls.filter((c) => c.path === '/api/v1/things/')
  assert.equal(thingCalls.length, 10) // 5 first tries + 5 single retries
})

test('a stale 401 (token already replaced by another request) retries with the current token, no second refresh', async () => {
  const { session, backend } = setup()
  await session.login('a@b.c', 'right')
  const gate = deferred()
  backend.thingGate = gate // the server holds the first request before checking its token
  const slow = session.request('/things/') // sent with ACCESS-1
  await new Promise((r) => setTimeout(r, 5))
  backend.expireAccess()
  const fast = await session.request('/things/') // 401 -> refresh -> ACCESS-2 -> retried
  assert.equal(fast.token, 'ACCESS-2')
  gate.resolve() // now the server refuses the held request's ACCESS-1
  const late = await slow
  assert.equal(late.token, 'ACCESS-2')
  assert.equal(refreshCalls(backend).length, 1, 'the stale 401 did not refresh again')
  assert.deepEqual(
    backend.calls.filter((c) => c.path === '/api/v1/things/').map((c) => c.auth),
    ['Bearer ACCESS-1', 'Bearer ACCESS-1', 'Bearer ACCESS-2', 'Bearer ACCESS-2'],
  )
})

test('a request is retried at most once: a second 401 ends the session', async () => {
  const { session, backend, storage, ended } = setup()
  await session.login('a@b.c', 'right')
  backend.alwaysReject = true
  await assert.rejects(session.request('/things/'), (e) => e.status === 401)
  assert.equal(refreshCalls(backend).length, 1)
  assert.equal(backend.calls.filter((c) => c.path === '/api/v1/things/').length, 2)
  assert.equal(storage.getItem(STORAGE_KEY), null)
  assert.deepEqual(ended, ['expired'])
  assert.equal(session.isSignedIn(), false)
})

test('an expired or revoked refresh token ends the session and clears storage', async () => {
  const { session, backend, storage, ended } = setup()
  await session.login('a@b.c', 'right')
  backend.expireAccess()
  backend.failRefresh = 401
  await assert.rejects(session.request('/things/'), (e) => e.status === 401 && e.code === 'token_invalid')
  assert.equal(storage.getItem(STORAGE_KEY), null)
  assert.deepEqual(ended, ['expired'])
})

test('a refresh that fails offline or with a server error keeps the session', async () => {
  for (const failure of ['network', 500]) {
    const { session, backend, storage, ended } = setup()
    await session.login('a@b.c', 'right')
    backend.expireAccess()
    backend.failRefresh = failure
    await assert.rejects(session.request('/things/'), (e) => e.status === (failure === 'network' ? 0 : 500))
    assert.equal(saved(storage).refresh, 'REFRESH-1', `kept after ${failure}`)
    assert.deepEqual(ended, [])
  }
})

test('a spent refresh token is never sent twice', async () => {
  const { session, backend } = setup()
  await session.login('a@b.c', 'right')
  for (let i = 0; i < 3; i++) {
    backend.expireAccess()
    await session.request('/things/')
  }
  const sent = refreshCalls(backend).map((c) => c.body.refresh)
  assert.deepEqual(sent, ['REFRESH-1', 'REFRESH-2', 'REFRESH-3'])
  assert.equal(new Set(sent).size, sent.length)
})

// --- sign-out --------------------------------------------------------------------------------

test('sign-out during a refresh waits for it and revokes the NEW refresh token', async () => {
  const { session, backend, storage, ended } = setup()
  await session.login('a@b.c', 'right')
  backend.expireAccess()
  backend.refreshGate = deferred()
  const inFlight = session.request('/things/').catch((e) => e)
  await new Promise((r) => setTimeout(r, 5))
  const out = session.logout()
  await new Promise((r) => setTimeout(r, 5))
  assert.equal(backend.calls.filter((c) => c.path === '/api/v1/auth/logout/').length, 0, 'logout waits for the refresh')
  backend.refreshGate.resolve()
  await out
  await inFlight
  assert.deepEqual(backend.revoked, ['REFRESH-2'])
  assert.equal(backend.refresh.size, 0, 'no live refresh token left on the server')
  assert.equal(storage.getItem(STORAGE_KEY), null)
  assert.equal(session.isSignedIn(), false)
  assert.ok(ended.includes('logout'))
})

test('sign-out clears everything locally even when the server call fails', async () => {
  for (const failure of ['network', 500]) {
    const { session, backend, storage, ended } = setup()
    await session.login('a@b.c', 'right')
    backend.failLogout = failure
    await session.logout()
    assert.equal(storage.getItem(STORAGE_KEY), null)
    assert.equal(session.isSignedIn(), false)
    assert.deepEqual(ended, ['logout'])
  }
})

test('no refresh starts while signing out, and a later 401 does not report a second session end', async () => {
  const { session, backend, ended } = setup()
  await session.login('a@b.c', 'right')
  await session.logout()
  backend.expireAccess()
  await assert.rejects(session.request('/things/'), (e) => e.status === 401)
  assert.equal(refreshCalls(backend).length, 0)
  assert.deepEqual(ended, ['logout'])
})

// --- restore and copied tabs -----------------------------------------------------------------

test('restore after a reload refreshes once and keeps the selected company', async () => {
  const backend = fakeBackend()
  const storage = memoryStorage()
  const first = setup({ backend, storage }).session
  await first.login('a@b.c', 'right')
  first.setCompanyId('co-1')
  first.dispose()
  const { session } = setup({ backend, storage }) // "reload": new module state, same tab storage
  assert.equal(await session.restore(), 'restored')
  assert.equal(saved(storage).refresh, 'REFRESH-2')
  assert.equal(session.getCompanyId(), 'co-1')
  assert.equal((await session.request('/things/')).token, 'ACCESS-2')
})

test('restore with nothing saved, or an unreadable record, is a clean signed-out start', async () => {
  const { session, backend } = setup()
  assert.equal(await session.restore(), 'none')
  const broken = memoryStorage({ [STORAGE_KEY]: '{not json' })
  const s2 = setup({ backend, storage: broken }).session
  assert.equal(await s2.restore(), 'none')
  assert.equal(broken.getItem(STORAGE_KEY), null)
  assert.equal(refreshCalls(backend).length, 0)
})

test('restore of an expired session ends it with a reason', async () => {
  const backend = fakeBackend()
  const storage = memoryStorage({ [STORAGE_KEY]: JSON.stringify({ v: 1, refresh: 'REFRESH-old', companyId: 'co-1', sid: 'x' }) })
  const { session, ended } = setup({ backend, storage })
  await assert.rejects(session.restore(), (e) => e.status === 401)
  assert.deepEqual(ended, ['expired'])
  assert.equal(storage.getItem(STORAGE_KEY), null)
})

test('a copied tab does not spend the original tab\'s refresh token', async () => {
  const backend = fakeBackend()
  const hub = channelHub()
  const original = setup({ backend, channel: hub })
  await original.session.login('a@b.c', 'right')
  original.session.setCompanyId('co-1')
  // tab duplication copies sessionStorage into the new tab
  const copy = memoryStorage(Object.fromEntries(original.storage.map))
  const duplicate = setup({ backend, storage: copy, channel: hub })
  assert.equal(await duplicate.session.restore(), 'duplicate')
  assert.equal(copy.getItem(STORAGE_KEY), null, 'the copy is discarded')
  assert.equal(refreshCalls(backend).length, 0, 'the copy never refreshed')
  assert.equal(saved(original.storage).refresh, 'REFRESH-1', 'the original keeps its token')
  backend.expireAccess()
  assert.equal((await original.session.request('/things/')).token, 'ACCESS-2', 'the original still works')
  original.session.dispose()
})

test('restoring twice in the same tab succeeds: the tab does not mistake itself for a copy', async () => {
  const backend = fakeBackend()
  const hub = channelHub()
  const first = setup({ backend, channel: hub })
  await first.session.login('a@b.c', 'right')
  first.session.setCompanyId('co-1')
  first.session.dispose()
  const { session, storage, ended } = setup({ backend, storage: first.storage, channel: hub }) // reload
  assert.equal(await session.restore(), 'restored')
  assert.equal(await session.restore(), 'restored', 'the second restore in the same tab is not a duplicate')
  assert.equal(refreshCalls(backend).length, 1, 'the retry reuses the session: no second refresh')
  assert.equal(saved(storage).refresh, 'REFRESH-2', 'the refresh token is kept')
  assert.equal(session.getCompanyId(), 'co-1')
  assert.deepEqual(ended, [])
  assert.equal((await session.request('/things/')).token, 'ACCESS-2')
  session.dispose()
})

test('"Try again" after the account failed to load keeps the session (no copied-tab sign-out)', async () => {
  // The order boot() uses: restore, load the account (fails), then on "Try again" restore and load again.
  const backend = fakeBackend()
  backend.workspacesPages = [[{ id: 'a', name: 'W a', slug: 'a', status: 'trial', timezone: 'UTC' }]]
  const hub = channelHub()
  const first = setup({ backend, channel: hub })
  await first.session.login('a@b.c', 'right')
  first.session.dispose()
  const { session, storage, ended } = setup({ backend, storage: first.storage, channel: hub }) // reload
  const load = () => fetchAllWorkspaces((path) => session.request(path), BASE)
  assert.equal(await session.restore(), 'restored')
  backend.failPage = 0
  await assert.rejects(load(), (e) => e.code === WORKSPACE_LIST_INCOMPLETE || e.status === 500)
  backend.failPage = null
  assert.equal(await session.restore(), 'restored', 'Try again is not treated as a copied tab')
  assert.equal(saved(storage)?.refresh, 'REFRESH-2', 'the saved session survived the retry')
  assert.equal(session.isSignedIn(), true)
  assert.deepEqual((await load()).map((w) => w.id), ['a'])
  assert.deepEqual(ended, [])
  session.dispose()
})

test('a genuinely copied tab is still detected after the original tab has restored twice', async () => {
  const backend = fakeBackend()
  const hub = channelHub()
  const original = setup({ backend, channel: hub })
  await original.session.login('a@b.c', 'right')
  assert.equal(await original.session.restore(), 'restored') // a retry in the original tab
  const copy = memoryStorage(Object.fromEntries(original.storage.map))
  const duplicate = setup({ backend, storage: copy, channel: hub })
  assert.equal(await duplicate.session.restore(), 'duplicate')
  assert.equal(copy.getItem(STORAGE_KEY), null, 'the copy is discarded')
  assert.equal(refreshCalls(backend).length, 0, 'neither tab spent the refresh token')
  assert.equal(saved(original.storage).refresh, 'REFRESH-1', 'the original keeps its token')
  assert.equal(duplicate.session.isSignedIn(), false)
  original.session.dispose()
  duplicate.session.dispose()
})

test('a tab reopened after the original closed restores normally', async () => {
  const backend = fakeBackend()
  const hub = channelHub()
  const original = setup({ backend, channel: hub })
  await original.session.login('a@b.c', 'right')
  const copy = memoryStorage(Object.fromEntries(original.storage.map))
  original.session.dispose() // the original tab is gone
  const reopened = setup({ backend, storage: copy, channel: hub })
  assert.equal(await reopened.session.restore(), 'restored')
  reopened.session.dispose()
})

// --- workspaces ------------------------------------------------------------------------------

const ws = (id, status = 'active') => ({ id, name: `W ${id}`, slug: id, status, timezone: 'UTC' })

async function signedIn(pages, extra = {}) {
  const backend = fakeBackend()
  backend.workspacesPages = pages
  Object.assign(backend, extra)
  const { session } = setup({ backend })
  await session.login('a@b.c', 'right')
  return { backend, list: () => fetchAllWorkspaces((path) => session.request(path), BASE) }
}
const workspaceCalls = (backend) => backend.calls.filter((c) => c.path.startsWith('/api/v1/auth/me/workspaces/')).map((c) => c.path)
const incompleteList = (e) => e instanceof ApiError && e.code === WORKSPACE_LIST_INCOMPLETE

test('the workspace list follows next links, whatever their format, until next is null', async () => {
  const { backend, list } = await signedIn([[ws('a'), ws('b')], [ws('c')], [ws('d', 'suspended')]])
  assert.deepEqual((await list()).map((w) => w.id), ['a', 'b', 'c', 'd'])
  assert.deepEqual(workspaceCalls(backend), [
    '/api/v1/auth/me/workspaces/',
    `/api/v1/auth/me/workspaces/?cursor=${btoa('1')}`,
    `/api/v1/auth/me/workspaces/?cursor=${btoa('2')}`,
  ])
  assert.ok(!workspaceCalls(backend).some((p) => p.includes('page=')), 'no page numbers are invented')
})

test('a relative next link on the same backend is followed', async () => {
  const { list } = await signedIn([[ws('a')], [ws('b')]], { nextFor: (i) => (i === 0 ? `/api/v1/auth/me/workspaces/?cursor=${btoa('1')}` : null) })
  assert.deepEqual((await list()).map((w) => w.id), ['a', 'b'])
})

test('a plain list answer is accepted as the whole list', async () => {
  const list = await fetchAllWorkspaces(async () => [ws('a')], BASE)
  assert.deepEqual(list.map((w) => w.id), ['a'])
})

test('a next link to another origin or outside /api/v1 is refused, never followed', async () => {
  for (const bad of ['https://evil.test/api/v1/auth/me/workspaces/?cursor=x', 'http://api.test:8080/api/v1/auth/me/workspaces/', 'http://api.test/admin/', 'http://user:pw@api.test/api/v1/x/', 'javascript:alert(1)']) {
    const { backend, list } = await signedIn([[ws('a')], [ws('b')]], { nextFor: () => bad })
    await assert.rejects(list(), incompleteList, bad)
    assert.equal(workspaceCalls(backend).length, 1, `${bad} was not requested`)
    assert.ok(!backend.calls.some((c) => c.path.includes('evil')), 'no request left the backend')
  }
})

test('a repeated next link stops with an error instead of looping', async () => {
  const { backend, list } = await signedIn([[ws('a')], [ws('b')]], { nextFor: () => `${BASE}/api/v1/auth/me/workspaces/?cursor=${btoa('1')}` })
  await assert.rejects(list(), incompleteList)
  assert.equal(workspaceCalls(backend).length, 2)
  const back = await signedIn([[ws('a')]], { nextFor: () => `${BASE}/api/v1/auth/me/workspaces/` })
  await assert.rejects(back.list(), incompleteList, 'a link back to the first page is a loop too')
})

test('a failed page rejects the whole list: no partial list is returned', async () => {
  const { list } = await signedIn([[ws('a')], [ws('b')], [ws('c')]], { failPage: 1 })
  await assert.rejects(list(), (e) => e instanceof ApiError && e.status === 500)
})

test('an unexpected answer in the middle of the list rejects it', async () => {
  let n = 0
  const pages = [{ results: [ws('a')], next: `${BASE}/api/v1/auth/me/workspaces/?cursor=1` }, [ws('b')]]
  await assert.rejects(fetchAllWorkspaces(async () => pages[n++], BASE), incompleteList)
  await assert.rejects(fetchAllWorkspaces(async () => ({ next: null }), BASE), incompleteList)
  await assert.rejects(fetchAllWorkspaces(async () => ({ results: [], next: 42 }), BASE), incompleteList)
})

test('next links are mapped back to /api/v1 paths only for the configured backend', () => {
  assert.equal(apiPathFromUrl('http://api.test', 'http://api.test/api/v1/auth/me/workspaces/?cursor=abc'), '/auth/me/workspaces/?cursor=abc')
  assert.equal(apiPathFromUrl('http://api.test', '/api/v1/x/?a=1'), '/x/?a=1')
  assert.equal(apiPathFromUrl('http://host/backend', 'http://host/backend/api/v1/x/'), '/x/')
  assert.equal(apiPathFromUrl('http://host/backend', 'http://host/api/v1/x/'), null)
  assert.equal(apiPathFromUrl('http://api.test', 'https://api.test/api/v1/x/'), null)
  assert.equal(apiPathFromUrl('http://api.test', 'http://api.test/api/v10/x/'), null)
  assert.equal(apiPathFromUrl('http://api.test', 'not a url at all :::'), '/not%20a%20url%20at%20all%20:::')
})

test('which workspace opens', () => {
  assert.deepEqual(chooseWorkspace([], null), { kind: 'none' })
  assert.deepEqual(chooseWorkspace([ws('a')], null), { kind: 'open', id: 'a', restored: false })
  assert.deepEqual(chooseWorkspace([ws('a'), ws('b')], null), { kind: 'choose', message: null, clearSaved: false })
  assert.deepEqual(chooseWorkspace([ws('a'), ws('b', 'suspended')], null), { kind: 'choose', message: null, clearSaved: false })
  assert.deepEqual(chooseWorkspace([ws('a', 'suspended')], null), { kind: 'choose', message: null, clearSaved: false })
  // restore only if still available
  assert.deepEqual(chooseWorkspace([ws('a'), ws('b')], 'b'), { kind: 'open', id: 'b', restored: true })
  assert.deepEqual(chooseWorkspace([ws('a')], 'gone'), { kind: 'choose', message: SAVED_WORKSPACE_GONE, clearSaved: true })
  assert.deepEqual(chooseWorkspace([ws('a'), ws('b', 'suspended')], 'b'), { kind: 'choose', message: SAVED_WORKSPACE_GONE, clearSaved: true })
  assert.deepEqual(chooseWorkspace([], 'gone'), { kind: 'choose', message: SAVED_WORKSPACE_GONE, clearSaved: true })
})

test('trial and active workspaces open; only suspended ones are refused', () => {
  assert.equal(isOpenable(ws('a', 'active')), true)
  assert.equal(isOpenable(ws('t', 'trial')), true)
  assert.equal(isOpenable(ws('s', 'suspended')), false)
  assert.equal(isSuspended(ws('t', 'trial')), false, 'trial is never labelled Suspended')
  assert.equal(isSuspended(ws('a', 'active')), false)
  assert.equal(isSuspended(ws('s', 'suspended')), true)
  // a single trial workspace opens by itself
  assert.deepEqual(chooseWorkspace([ws('t', 'trial')], null), { kind: 'open', id: 't', restored: false })
  // a saved trial workspace is restored
  assert.deepEqual(chooseWorkspace([ws('a'), ws('t', 'trial')], 't'), { kind: 'open', id: 't', restored: true })
  // a saved suspended workspace is refused and the saved id is cleared
  assert.deepEqual(chooseWorkspace([ws('t', 'trial'), ws('s', 'suspended')], 's'), { kind: 'choose', message: SAVED_WORKSPACE_GONE, clearSaved: true })
  // trial counts as openable when choosing
  assert.deepEqual(chooseWorkspace([ws('a'), ws('t', 'trial')], null), { kind: 'choose', message: null, clearSaved: false })
})

test('the selected company survives refresh rotation and is cleared with the session', async () => {
  const { session, backend, storage } = setup()
  await session.login('a@b.c', 'right')
  session.setCompanyId('co-9')
  backend.expireAccess()
  await session.request('/things/')
  assert.equal(saved(storage).companyId, 'co-9')
  session.setCompanyId(null)
  assert.equal(session.getCompanyId(), null)
  await session.logout()
  assert.equal(session.getCompanyId(), null)
})

// --- errors ----------------------------------------------------------------------------------

test('errors keep the server detail, code, fields, current version and Retry-After', async () => {
  const conflict = await errorFromResponse(json(409, { detail: 'Changed.', code: 'version_conflict', current_version: 7 }))
  assert.deepEqual([conflict.status, conflict.code, conflict.detail, conflict.currentVersion], [409, 'version_conflict', 'Changed.', 7])
  const invalid = await errorFromResponse(json(400, { detail: 'Bad.', code: 'invalid_request', fields: { email: ['Required.'] } }))
  assert.deepEqual(invalid.fields, { email: ['Required.'] })
  const limited = await errorFromResponse(json(429, { detail: 'Too many failed attempts.', code: 'too_many_attempts' }, { 'Retry-After': '900' }))
  assert.equal(limited.retryAfter, 900)
  const html = await errorFromResponse(new Response('<html>oops</html>', { status: 502 }))
  assert.equal(html.status, 502)
  assert.equal(html.detail, 'Something went wrong.')
  const offline = toApiError(new TypeError('fetch failed'))
  assert.deepEqual([offline.status, offline.code], [0, 'network_error'])
  const aborted = toApiError(Object.assign(new Error('x'), { name: 'AbortError' }))
  assert.equal(aborted.code, 'aborted')
})

test('no token ever appears in an error', async () => {
  const { session, backend } = setup()
  await session.login('a@b.c', 'right')
  backend.alwaysReject = true
  const error = await session.request('/things/').catch((e) => e)
  const text = `${error.message} ${JSON.stringify(error)} ${String(error.stack)}`
  for (const token of ['ACCESS-1', 'ACCESS-2', 'REFRESH-1', 'REFRESH-2']) assert.ok(!text.includes(token), token)
})
