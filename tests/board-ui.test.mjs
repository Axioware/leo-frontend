// D2.1b board page in a real browser, in API mode, against a FAKE backend (no server, no database).
// Run: npm run test:board-ui   (builds an API-mode copy into a temp folder, needs Google Chrome)
//
// The build points VITE_API_BASE_URL at http://api.test, a name that never resolves; every request
// to it is answered in the browser by Playwright's router below. The build's envDir is an empty temp
// folder, so no .env file of the project is read.
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { build, preview } from 'vite'

const ROOT = path.resolve(import.meta.dirname, '..')
const API = 'http://api.test'
const PORT = 4189
const BASE = `http://localhost:${PORT}`

const CID = '0c000000-0000-4000-8000-000000000001'
const ACTIVE = '0b000000-0000-4000-8000-000000000001'
const MARKET = '0b000000-0000-4000-8000-000000000002'
const OPS_UC = '0b000000-0000-4000-8000-000000000005'
const OPS_CLOSED = '0b000000-0000-4000-8000-000000000007'

let tmp, server, browser

before(async () => {
  tmp = mkdtempSync(path.join(tmpdir(), 'leo-board-ui-'))
  const envDir = path.join(tmp, 'env') // empty: no .env is loaded
  const outDir = path.join(tmp, 'dist')
  mkdirSync(envDir)
  process.env.VITE_API_BASE_URL = API
  await build({ root: ROOT, envDir, logLevel: 'error', build: { outDir, emptyOutDir: true } })
  server = await preview({ root: ROOT, envDir, logLevel: 'error', build: { outDir }, preview: { port: PORT, strictPort: true } })
  browser = await chromium.launch({ channel: 'chrome' })
})

after(async () => {
  await browser?.close()
  await server?.close()
  if (tmp) rmSync(tmp, { recursive: true, force: true })
})

// --- fake backend -------------------------------------------------------------------------------

const ref = (id, key, name) => ({ id, key, name })
const card = (id, number, over = {}) => ({
  id, number, name: `Seller ${number}`, phone: '(555) 010-0000', address: `${number} Oak St, Austin, TX`,
  board: ref(ACTIVE, 'active_leads', 'Active Leads'), stage: ref('st-new', 'new_leads', 'New Leads'),
  stage_entered_at: '2026-12-20T10:00:00Z', temperature: '', channel: null, vendor: null, source: ref('src', 'manual', 'Manual'),
  seats: [{ role: 'sales_rep', membership_id: 'm-1', assigned_at: '2026-12-20T10:00:00Z' }], tags: [],
  asking_price: null, archived_at: null, created_at: '2026-12-01T10:00:00Z', updated_at: '2026-12-21T10:00:00Z', version: 3, ...over,
})
const boardItem = (id, key, name, kind, position) => ({ id, key, name, kind, position, built_in: true, is_active: true, stages: [] })
// The backend's order: kind, then position (operations first).
const BOARDS = [
  boardItem(OPS_UC, 'under_contract', 'Under Contract', 'operations', 4),
  boardItem(OPS_CLOSED, 'closed', 'Closed', 'operations', 6),
  boardItem(MARKET, 'on_market', 'On Market', 'sales', 1),
  boardItem(ACTIVE, 'active_leads', 'Active Leads', 'sales', 0),
]
const sort = { active: 'newest', options: [{ key: 'newest', label: 'Newest first' }] }
const salesTabs = [
  { id: ACTIVE, key: 'active_leads', name: 'Active Leads', kind: 'sales', position: 0, count: 165 },
  { id: MARKET, key: 'on_market', name: 'On Market', kind: 'sales', position: 1, count: 3 },
]

const VIEWS = {
  [ACTIVE]: {
    board: { id: ACTIVE, key: 'active_leads', name: 'Active Leads', kind: 'sales', position: 0 }, page_size: 50, sort, header_total: 175, tabs: salesTabs,
    columns: [
      { id: 'st-new', key: 'new_leads', name: 'New Leads', color: '#ec4899', position: 0, count: 120, next_cursor: 'c1', cards: [
        card('L1', 1042, { name: 'Jane Doe', temperature: 'hot', asking_price: '185000.10', tags: [{ id: 't1', name: 'Motivated', color: '' }], vendor: ref('v1', '', 'Acme Mailers') }),
        card('L2', 1041),
      ] },
      { id: 'st-disc', key: 'discovery', name: 'Discovery', color: '#f59e0b', position: 1, count: 0, next_cursor: null, cards: [] },
      { id: 'st-pre', key: 'under_contract_pre_operation', name: 'Under Contract, Pre Operation', color: '#64748b', position: 6, count: 45, next_cursor: null, cards: [card('L3', 900)] },
    ],
    handoff: {
      id: 'handoff', name: 'Under Contract', source_board: { id: OPS_UC, key: 'under_contract', name: 'Under Contract', kind: 'operations', position: 4 }, count: 10, next_cursor: 'h1',
      cards: [card('D1', 700, { board: ref(OPS_UC, 'under_contract', 'Under Contract'), stage: ref('op-esc', 'in_escrow', 'In Escrow') })],
    },
    financials: { supported: false },
  },
  [MARKET]: {
    board: { id: MARKET, key: 'on_market', name: 'On Market', kind: 'sales', position: 1 }, page_size: 50, sort, header_total: 3, tabs: salesTabs,
    columns: [{ id: 'st-m-new', key: 'new_leads', name: 'Market New Leads', color: '#ec4899', position: 0, count: 3, next_cursor: null, cards: [card('M1', 5, { board: ref(MARKET, 'on_market', 'On Market') })] }],
    handoff: null, financials: { supported: false },
  },
  [OPS_UC]: {
    board: { id: OPS_UC, key: 'under_contract', name: 'Under Contract', kind: 'operations', position: 4 }, page_size: 50, sort, header_total: 2,
    tabs: [{ id: OPS_UC, key: 'under_contract', name: 'Under Contract', kind: 'operations', position: 4, count: 2 }, { id: OPS_CLOSED, key: 'closed', name: 'Closed', kind: 'operations', position: 6, count: 0 }],
    columns: [
      { id: 'op-uc', key: 'under_contract', name: 'Under Contract', color: '#e5e7eb', position: 0, count: 1, next_cursor: null, cards: [card('D2', 701, { stage: ref('op-uc', 'under_contract', 'Under Contract') })] },
      { id: 'op-esc', key: 'in_escrow', name: 'In Escrow', color: '#22c55e', position: 7, count: 1, next_cursor: null, cards: [card('D3', 702)] },
    ],
    handoff: null, financials: { supported: false },
  },
}

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type, accept', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' }

const TAG_A = 'aaaaaaaa-0000-4000-8000-00000000000a'
const TAG_B = 'aaaaaaaa-0000-4000-8000-00000000000b'
const tagItem = (id, name) => ({ id, name, color: '', usage_count: 1, created_at: '2026-12-01T10:00:00Z', updated_at: '2026-12-01T10:00:00Z' })
const TAGS = [tagItem(TAG_A, 'Motivated'), tagItem(TAG_B, 'Probate')]

/**
 * One fake backend per test: `views` answers board views, `onView(boardId, n, searchParams)` can
 * override (errors, delays, filtered answers); `onTags(n)` overrides the tag list.
 */
async function openApp(opts = {}) {
  const state = { calls: [], viewCalls: [], pageCalls: [], tagCalls: 0, aborted: [], unexpected: [], boards: opts.boards ?? BOARDS, views: opts.views ?? VIEWS, onView: opts.onView ?? null, onPage: opts.onPage ?? null, onTags: opts.onTags ?? null }
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, ...(opts.timezoneId ? { timezoneId: opts.timezoneId } : {}) })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('requestfailed', (r) => { if (r.url().includes('/columns/')) state.aborted.push(new URL(r.url()).pathname + new URL(r.url()).search) })
  await page.route(`${API}/**`, async (route) => {
    const req = route.request()
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    const url = new URL(req.url())
    const p = url.pathname
    state.calls.push(`${req.method()} ${p}${url.search}`)
    // A request the page has cancelled can no longer be answered: ignore that.
    const reply = (status, body) => route.fulfill({ status, headers: { ...cors, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {})
    if (p === '/api/v1/auth/login/') return reply(200, { access: 'ACCESS', refresh: 'REFRESH' })
    if (p === '/api/v1/auth/refresh/') return reply(200, { access: 'ACCESS', refresh: 'REFRESH' }) // a page reload restores the session
    if (p === '/api/v1/auth/me/') return reply(200, { id: 'u1', email: 'a@example.com', first_name: 'Ava', last_name: 'Test', full_name: 'Ava Test', phone: '', email_verified: true, created_at: '2026-01-01T00:00:00Z', last_login: null })
    if (p === '/api/v1/auth/me/workspaces/') return reply(200, [{ id: CID, name: 'Test Co', slug: 'test-co', status: 'active', timezone: 'UTC' }])
    if (p === `/api/v1/companies/${CID}/me/`) return reply(200, { company: { id: CID, name: 'Test Co', slug: 'test-co', status: 'active', timezone: 'UTC' }, membership: { id: 'm-1', access_level: 'admin', joined_at: null }, permissions: { 'leads.view': 'all' } })
    if (p === `/api/v1/companies/${CID}/boards/`) return reply(200, state.boards)
    if (p === `/api/v1/companies/${CID}/tags/`) {
      state.tagCalls += 1
      const custom = state.onTags ? await state.onTags(state.tagCalls) : null
      return custom ? reply(custom.status, custom.body) : reply(200, TAGS)
    }
    const view = new RegExp(`^/api/v1/companies/${CID}/boards/([^/]+)/view/$`).exec(p)
    if (view) {
      const boardId = decodeURIComponent(view[1])
      state.viewCalls.push({ boardId, search: url.search, auth: req.headers().authorization })
      if (state.onView) {
        const custom = await state.onView(boardId, state.viewCalls.length, url.searchParams)
        if (custom) return reply(custom.status, custom.body)
      }
      return state.views[boardId] ? reply(200, state.views[boardId]) : reply(404, { detail: 'No such board.', code: 'board_not_found' })
    }
    const cards = new RegExp(`^/api/v1/companies/${CID}/boards/([^/]+)/columns/([^/]+)/cards/$`).exec(p)
    if (cards) {
      const call = { boardId: decodeURIComponent(cards[1]), column: decodeURIComponent(cards[2]), cursor: url.searchParams.get('cursor'), search: url.search }
      state.pageCalls.push(call)
      const answer = state.onPage ? await state.onPage(call, state.pageCalls.length) : null
      return answer ? reply(answer.status ?? 200, answer.body) : reply(404, { detail: 'No such stage on this board.', code: 'stage_not_found' })
    }
    state.unexpected.push(`${req.method()} ${p}`)
    return reply(404, { detail: 'Not found.', code: 'not_found' })
  })
  return { context, page, state, errors }
}

async function signInTo(page, next) {
  await page.goto(`${BASE}/login?next=${encodeURIComponent(next)}`)
  await page.getByLabel('Email').fill('a@example.com')
  await page.getByLabel('Password').fill('right')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.waitForURL((u) => u.pathname === next.split('?')[0])
}

const columnIds = (page) => page.locator('[data-column-id]').evaluateAll((els) => els.map((e) => [e.dataset.columnId, e.dataset.columnKind, e.querySelector('[data-testid=column-count]').textContent]))
const cardIds = (page) => page.locator('[data-card-id]').evaluateAll((els) => els.map((e) => e.dataset.cardId))

// --- tests ----------------------------------------------------------------------------------------

test('Sales opens its first board by position (not list order) and renders the server overview', async () => {
  const { context, page, state, errors } = await openApp()
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()

  assert.deepEqual(state.viewCalls.map((c) => c.boardId), [ACTIVE])
  assert.equal(state.viewCalls[0].search, '', 'no filters, no cursor')
  assert.equal(state.viewCalls[0].auth, 'Bearer ACCESS', 'through the app session')
  assert.equal((await page.locator('h1').first().textContent()).trim(), 'Sales')
  assert.ok((await page.locator('#content').innerText()).includes('175 leads'), 'header total from the server')

  const tabs = await page.getByRole('tab').allTextContents()
  assert.deepEqual(tabs, ['Active Leads165', 'On Market3'], 'server tabs and counts')
  assert.equal(await page.getByRole('tab', { name: /Active Leads/ }).getAttribute('aria-selected'), 'true')

  assert.deepEqual(await columnIds(page), [
    ['st-new', 'stage', '120'], ['st-disc', 'stage', '0'], ['st-pre', 'stage', '45'], ['handoff', 'handoff', '10'],
  ], 'server order and server counts; the hand-off last')
  assert.deepEqual(await cardIds(page), ['L1', 'L2', 'L3', 'D1'], 'exactly the server cards: no demo data')
  assert.equal(await page.locator('[data-column-id="st-new"] [data-testid=load-more]').textContent(), 'Load more · 118 more')
  assert.equal(await page.locator('[data-column-id="st-pre"] [data-testid=load-more]').count(), 0, 'no Load more when the server sends no cursor')
  assert.equal(await page.locator('[data-column-id="st-disc"]').getByText('No leads in this stage').count(), 1)
  assert.equal(await page.getByText('Drag a card here').count(), 0, 'no drag hint in API mode')
  assert.deepEqual(state.unexpected, [])
  assert.deepEqual(errors, [])
  await context.close()
})

test('the hand-off column: source board title, Operations stage on each card, server count, fold', async () => {
  const { context, page } = await openApp()
  await signInTo(page, '/pipeline')
  const handoff = page.locator('[data-column-id="handoff"]')
  await handoff.waitFor()
  assert.equal((await handoff.locator('h2').textContent()).trim(), 'Under Contract')
  assert.deepEqual(await handoff.locator('[data-testid=handoff-stage]').allTextContents(), ['Operations stage: In Escrow'])
  assert.equal(await page.locator('[data-column-id="st-new"] [data-testid=handoff-stage]').count(), 0, 'regular cards have no stage label')
  assert.equal(await handoff.locator('[data-testid=load-more]').textContent(), 'Load more · 9 more')

  await handoff.getByRole('button', { name: 'Fold Under Contract away' }).click()
  const folded = page.getByRole('button', { name: 'Unfold Under Contract' })
  await folded.waitFor()
  assert.match(await folded.innerText(), /10/)
  await folded.click()
  await handoff.waitFor()
  await context.close()
})

test('cards draw only supported fields, keep the exact asking price, and never open mock lead details', async () => {
  const { context, page } = await openApp()
  await signInTo(page, '/pipeline')
  const jane = page.locator('[data-card-id="L1"]')
  await jane.waitFor()
  const text = await jane.innerText()
  assert.match(text, /1042 Oak St/)
  assert.match(text, /Jane Doe · \(555\) 010-0000/)
  assert.match(text, /\$185,000\.10/, 'decimal string, cents kept')
  assert.match(text, /Motivated/)
  assert.match(text, /Manual · Acme Mailers/)
  assert.match(text, /Created Dec 1/)
  assert.match(text, /In stage/)
  assert.doesNotMatch(text, /Open|After hours|Scheduled Close|calls|Bot/i)
  assert.equal(await jane.locator('img, [class*="rounded-full"][class*="ring"]').count(), 0, 'no seat avatars')

  await jane.click()
  await page.getByRole('dialog').waitFor()
  assert.match(await page.getByRole('dialog').innerText(), /Lead detail isn't connected yet[\s\S]*lead #1042/)
  assert.equal(new URL(page.url()).pathname, '/pipeline', 'no navigation to the mock lead page')
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  await context.close()
})

test('unsupported and local-only controls are not offered in API mode', async () => {
  const { context, page } = await openApp()
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()
  for (const name of ['New Lead', 'Board view', 'Table view', 'Filter by', 'Channel / Vendor', 'Owner', 'Team / manager', 'Deal type', 'Fields to Show', 'Choose columns']) {
    assert.equal(await page.getByRole('button', { name, exact: true }).count() + await page.getByRole('radio', { name, exact: true }).count(), 0, `${name} hidden`)
  }
  assert.equal(await page.getByRole('button', { name: 'Drag to reorder the boards' }).count(), 0, 'tabs cannot be dragged')
  assert.equal(await page.getByRole('button', { name: /^Edit column/ }).count(), 0, 'no column rename / recolour')
  assert.equal(await page.locator('[aria-roledescription="sortable"]').count(), 0, 'no drag and drop')
  assert.equal(await page.getByRole('textbox', { name: 'Search', exact: true }).isEnabled(), true, 'search is connected (D2.1d)')
  for (const name of ['Temp', 'Date lead created', 'Tags']) assert.equal(await page.getByRole('button', { name, exact: true }).isEnabled(), true, `${name} is connected`)
  assert.match(await page.getByLabel('Sort: Newest first').innerText(), /Newest first/)
  await context.close()
})

test('Operations opens an Operations board, with no hand-off and no financial totals', async () => {
  const { context, page, state } = await openApp()
  await signInTo(page, '/transactions')
  await page.locator('[data-column-id="op-uc"]').waitFor()
  assert.deepEqual(state.viewCalls.map((c) => c.boardId), [OPS_UC])
  assert.deepEqual(await columnIds(page), [['op-uc', 'stage', '1'], ['op-esc', 'stage', '1']])
  const content = await page.locator('#content').innerText()
  assert.match(content, /2 deals/)
  assert.doesNotMatch(content, /In escrow\n|Proj profit/, 'no financial summary')
  assert.equal(await page.locator('[data-column-id="handoff"]').count(), 0)
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['Under Contract2', 'Closed0'])
  await context.close()
})

test('an explicit board UUID in the URL opens that board; tabs put the board UUID in the URL', async () => {
  const { context, page, state } = await openApp()
  await signInTo(page, `/pipeline?board=${MARKET}`)
  await page.locator('[data-column-id="st-m-new"]').waitFor()
  assert.deepEqual(state.viewCalls.map((c) => c.boardId), [MARKET], 'only the requested board is fetched')
  await page.getByRole('tab', { name: /Active Leads/ }).click()
  await page.locator('[data-column-id="st-new"]').waitFor()
  assert.equal(new URL(page.url()).searchParams.get('board'), ACTIVE)
  await context.close()
})

test('a board of the other kind in the URL is refused, not silently swapped; the default is offered', async () => {
  const { context, page, state } = await openApp()
  await signInTo(page, `/pipeline?board=${OPS_UC}`)
  await page.getByText("This board isn't available.").waitFor()
  assert.deepEqual(state.viewCalls, [], 'nothing fetched for the refused board')
  assert.equal(await page.locator('[data-card-id]').count(), 0)
  await page.getByRole('button', { name: 'Open Active Leads' }).click()
  await page.locator('[data-column-id="st-new"]').waitFor()
  assert.equal(new URL(page.url()).searchParams.get('board'), ACTIVE)
  await context.close()
})

test('no board of the kind: a no-access state, no request, no demo data', async () => {
  const { context, page, state } = await openApp({ boards: BOARDS.filter((b) => b.kind === 'sales') })
  await signInTo(page, '/transactions')
  await page.getByText("You don't have access to the Operations boards.").waitFor()
  assert.deepEqual(state.viewCalls, [])
  assert.equal(await page.locator('[data-column-id], [data-card-id]').count(), 0)
  await context.close()
})

test('an API error shows the server message and a retry with the same company and board; never demo data', async () => {
  let fail = true
  const { context, page, state } = await openApp({ onView: () => (fail ? { status: 503, body: { detail: 'The server is busy.', code: 'error' } } : null) })
  await signInTo(page, '/pipeline')
  await page.getByText("The board couldn't be loaded.").waitFor()
  assert.match(await page.locator('#content').innerText(), /The server is busy\./)
  assert.equal(state.viewCalls.length, 2, 'a 5xx is retried once automatically, then shown')
  assert.equal(await page.locator('[data-column-id], [data-card-id]').count(), 0, 'no fallback data')
  fail = false
  await page.getByRole('button', { name: 'Try again' }).click()
  await page.locator('[data-column-id="st-new"]').waitFor()
  assert.deepEqual(state.viewCalls.map((c) => c.boardId), [ACTIVE, ACTIVE, ACTIVE])
  assert.ok(state.calls.every((c) => !c.includes('/companies/') || c.includes(CID)), 'always the open company')
  await context.close()
})

test('404 board_not_found and 403 are presented without retries or permission details', async () => {
  const gone = await openApp({ onView: () => ({ status: 404, body: { detail: 'No such board.', code: 'board_not_found' } }) })
  await signInTo(gone.page, '/pipeline')
  await gone.page.getByText("This board isn't available.").waitFor()
  assert.equal(gone.state.viewCalls.length, 1, 'a 404 is final')
  assert.equal(await gone.page.getByRole('button', { name: 'Open On Market' }).count(), 1)
  await gone.context.close()

  const denied = await openApp({ onView: () => ({ status: 403, body: { detail: 'You do not have permission to perform this action: leads.view', code: 'permission_denied' } }) })
  await signInTo(denied.page, '/pipeline')
  await denied.page.getByText("You don't have access to this board.").waitFor()
  assert.doesNotMatch(await denied.page.locator('#content').innerText(), /leads\.view/)
  assert.equal(denied.state.viewCalls.length, 1)
  await denied.context.close()
})

test('switching boards never shows the previous board as the new one while it loads', async () => {
  let release
  const gate = new Promise((r) => { release = r })
  const { context, page } = await openApp({ onView: async (boardId) => { if (boardId === MARKET) await gate; return null } })
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()
  await page.getByRole('tab', { name: /On Market/ }).click()
  await page.getByText('Loading…').waitFor()
  assert.equal(await page.locator('[data-column-id="st-new"]').count(), 0, 'Active Leads columns are gone')
  assert.equal(await page.getByRole('tab', { name: /On Market/ }).getAttribute('aria-selected'), 'true')
  release()
  await page.locator('[data-column-id="st-m-new"]').waitFor()
  assert.deepEqual(await cardIds(page), ['M1'])
  await context.close()
})

test('API mode: /leads/:id never shows a demo lead; it says details are not connected and links back to the boards', async () => {
  const { context, page, state, errors } = await openApp()
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()

  // ld_0001 is a real demo lead id: in demo mode it opens a full lead page.
  await page.goto(`${BASE}/leads/ld_0001`)
  await page.getByRole('heading', { name: "Lead detail isn't connected yet" }).waitFor()
  assert.equal(await page.getByRole('tablist', { name: 'Lead sections' }).count(), 0, 'no demo lead page')
  for (const name of ['Deal', 'Conversation', 'Tools']) assert.equal(await page.getByRole('tab', { name, exact: true }).count(), 0)
  assert.doesNotMatch(await page.locator('#content').innerText(), /Lead not found|Reset demo data/)
  assert.ok(!state.calls.some((c) => c.includes('/leads/')), 'no lead request is made either')

  await page.getByRole('link', { name: 'Back to Sales' }).click()
  await page.waitForURL((u) => u.pathname === '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()

  await page.goto(`${BASE}/leads/${'44444444-4444-4444-8444-444444444444'}`)
  await page.getByRole('link', { name: 'Back to Operations' }).click()
  await page.waitForURL((u) => u.pathname === '/transactions')
  await page.locator('[data-column-id="op-uc"]').waitFor()
  assert.deepEqual(errors, [])
  await context.close()
})

// --- D2.1c: Load more ------------------------------------------------------------------------------

const run = (prefix, from, n, over = {}) => Array.from({ length: n }, (_, i) => card(`${prefix}${from + i}`, 5000 - from - i, over))
const escrow = { board: ref(OPS_UC, 'under_contract', 'Under Contract'), stage: ref('op-esc', 'in_escrow', 'In Escrow') }
/** Active Leads with three pageable columns: New Leads (120), Pre Operation (60) and the hand-off (55). */
const BIG = {
  ...VIEWS[ACTIVE],
  columns: [
    { id: 'st-new', key: 'new_leads', name: 'New Leads', color: '#ec4899', position: 0, count: 120, next_cursor: 'p1', cards: run('N', 1, 50) },
    { id: 'st-disc', key: 'discovery', name: 'Discovery', color: '#f59e0b', position: 1, count: 0, next_cursor: null, cards: [] },
    { id: 'st-pre', key: 'under_contract_pre_operation', name: 'Under Contract, Pre Operation', color: '#64748b', position: 6, count: 60, next_cursor: 'q1', cards: run('P', 1, 50) },
  ],
  handoff: { ...VIEWS[ACTIVE].handoff, count: 55, next_cursor: 'h1', cards: run('H', 1, 50, escrow) },
}
const PAGES = {
  'st-new|p1': { count: 120, cards: run('N', 51, 50), next_cursor: 'p2' },
  'st-new|p2': { count: 120, cards: run('N', 101, 20), next_cursor: null },
  'st-pre|q1': { count: 60, cards: run('P', 51, 10), next_cursor: null },
  'handoff|h1': { count: 55, cards: run('H', 51, 5, escrow), next_cursor: null },
}
const pageOf = (call) => {
  const page = PAGES[`${call.column}|${call.cursor}`]
  return page && { status: 200, body: { board_id: call.boardId, column: call.column, ...page } }
}
const range = (prefix, from, to) => Array.from({ length: to - from + 1 }, (_, i) => `${prefix}${from + i}`)
const colCards = (page, id) => page.locator(`[data-column-id="${id}"] [data-card-id]`).evaluateAll((els) => els.map((e) => e.dataset.cardId))
const colCount = (page, id) => page.locator(`[data-column-id="${id}"] [data-testid=column-count]`).textContent()
const loadMore = (page, id) => page.locator(`[data-column-id="${id}"] [data-testid=load-more]`)
const gate = () => { let open; const promise = new Promise((r) => { open = r }); return { promise, open } }

test('Load more pages one column to the end: cursor progression, server order, fixed counts, others untouched', async () => {
  const { context, page, state, errors } = await openApp({ views: { ...VIEWS, [ACTIVE]: BIG }, onPage: pageOf })
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()
  assert.deepEqual(await colCards(page, 'st-new'), range('N', 1, 50), 'the first 50 only')
  assert.equal(await loadMore(page, 'st-new').textContent(), 'Load more · 70 more')
  assert.deepEqual(state.pageCalls, [], 'nothing loads until asked')

  await loadMore(page, 'st-new').click()
  await page.locator('[data-card-id="N100"]').waitFor()
  assert.deepEqual(await colCards(page, 'st-new'), range('N', 1, 100))
  assert.equal(await loadMore(page, 'st-new').textContent(), 'Load more · 20 more')

  await loadMore(page, 'st-new').click()
  await page.locator('[data-card-id="N120"]').waitFor()
  assert.deepEqual(await colCards(page, 'st-new'), range('N', 1, 120), 'appended in server order, no duplicates')
  assert.equal(await loadMore(page, 'st-new').count(), 0, 'gone after the final page')

  assert.deepEqual(state.pageCalls.map((c) => [c.boardId, c.column, c.cursor, c.search]), [
    [ACTIVE, 'st-new', 'p1', '?cursor=p1'],
    [ACTIVE, 'st-new', 'p2', '?cursor=p2'],
  ], 'the stage endpoint, each time with the cursor the previous answer gave')
  assert.equal(await colCount(page, 'st-new'), '120', 'the server count, not the loaded cards')
  assert.deepEqual(await colCards(page, 'st-pre'), range('P', 1, 50), 'another column is untouched')
  assert.equal(await loadMore(page, 'st-pre').textContent(), 'Load more · 10 more')
  assert.equal(await colCount(page, 'handoff'), '55')
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['Active Leads165', 'On Market3'], 'tab counts unchanged')
  assert.match(await page.locator('#content').innerText(), /175 leads/, 'header total unchanged')
  assert.equal(state.viewCalls.length, 1, 'no overview reload')
  assert.deepEqual(errors, [])
  await context.close()
})

test('the hand-off pages through its own endpoint and cursor, keeping each card\'s Operations stage', async () => {
  const { context, page, state } = await openApp({ views: { ...VIEWS, [ACTIVE]: BIG }, onPage: pageOf })
  await signInTo(page, '/pipeline')
  await loadMore(page, 'handoff').click()
  await page.locator('[data-card-id="H55"]').waitFor()
  assert.deepEqual(state.pageCalls.map((c) => [c.column, c.cursor]), [['handoff', 'h1']], '/columns/handoff/cards/, never a stage endpoint')
  assert.deepEqual(await colCards(page, 'handoff'), range('H', 1, 55))
  assert.equal(await page.locator('[data-column-id="handoff"] [data-testid=handoff-stage]').count(), 55)
  assert.equal(await loadMore(page, 'handoff').count(), 0)
  assert.equal(await colCount(page, 'handoff'), '55')
  assert.deepEqual(await colCards(page, 'st-new'), range('N', 1, 50), 'regular columns untouched')
  assert.equal(await loadMore(page, 'st-new').textContent(), 'Load more · 70 more')
  const order = await page.locator('[data-column-id]').evaluateAll((els) => els.map((e) => e.dataset.columnId))
  assert.equal(order.at(-1), 'handoff', 'still the last column')
  await context.close()
})

test('while a page loads the button is busy and further clicks send nothing', async () => {
  const g = gate()
  const { context, page, state } = await openApp({ views: { ...VIEWS, [ACTIVE]: BIG }, onPage: async (call) => { await g.promise; return pageOf(call) } })
  await signInTo(page, '/pipeline')
  const button = loadMore(page, 'st-new')
  await button.click()
  await page.locator('[data-column-id="st-new"] [data-testid=load-more][aria-busy="true"]').waitFor()
  assert.equal(await button.textContent(), 'Loading…')
  assert.equal(await button.isDisabled(), true)
  await button.click({ force: true }).catch(() => {})
  await button.evaluate((el) => { el.disabled = false; el.click(); el.click() }) // React still treats the button as disabled and drops these clicks
  await page.waitForTimeout(150)
  assert.equal(state.pageCalls.length, 1, 'one request in flight per column')
  g.open()
  await page.locator('[data-card-id="N100"]').waitFor()
  assert.deepEqual(await colCards(page, 'st-new'), range('N', 1, 100))
  assert.equal(state.pageCalls.length, 1)
  await context.close()
})

test('a failed page shows an error and Try again asks for the same cursor', async () => {
  let fail = true
  const { context, page, state } = await openApp({ views: { ...VIEWS, [ACTIVE]: BIG }, onPage: (call) => (fail ? { status: 503, body: { detail: 'The server is busy.', code: 'error' } } : pageOf(call)) })
  await signInTo(page, '/pipeline')
  await loadMore(page, 'st-new').click()
  const alert = page.locator('[data-column-id="st-new"] [data-testid=load-more-error]')
  await alert.waitFor()
  assert.match(await alert.innerText(), /The server is busy\./)
  assert.deepEqual(await colCards(page, 'st-new'), range('N', 1, 50), 'nothing appended, nothing replaced')
  assert.equal(await loadMore(page, 'st-pre').isDisabled(), false, 'other columns still work')
  fail = false
  await alert.getByRole('button', { name: 'Try again' }).click()
  await page.locator('[data-card-id="N100"]').waitFor()
  assert.deepEqual(state.pageCalls.map((c) => c.cursor), ['p1', 'p1'], 'the retry reuses the same cursor')
  assert.equal(await alert.count(), 0)
  assert.equal(await loadMore(page, 'st-new').textContent(), 'Load more · 20 more')
  await context.close()
})

test('a refused cursor (invalid_cursor) offers a board reload, which starts the column over', async () => {
  const { context, page, state } = await openApp({ views: { ...VIEWS, [ACTIVE]: BIG }, onPage: () => ({ status: 400, body: { detail: 'The cursor is not valid for this column and these filters. Reload the column.', code: 'invalid_cursor' } }) })
  await signInTo(page, '/pipeline')
  await loadMore(page, 'st-new').click()
  const alert = page.locator('[data-column-id="st-new"] [data-testid=load-more-error]')
  await alert.waitFor()
  assert.match(await alert.innerText(), /This column has changed since it was loaded\./)
  await alert.getByRole('button', { name: 'Reload the board' }).click()
  await page.waitForFunction(() => !document.querySelector('[data-testid=load-more-error]'))
  assert.equal(state.viewCalls.length, 2, 'the overview was reloaded')
  assert.equal(await loadMore(page, 'st-new').textContent(), 'Load more · 70 more', 'back to the fresh overview')
  await context.close()
})

test('switching boards while a page loads cancels it: no stale cards on either board', async () => {
  const g = gate()
  const { context, page, state } = await openApp({ views: { ...VIEWS, [ACTIVE]: BIG }, onPage: async (call) => { await g.promise; return pageOf(call) } })
  await signInTo(page, '/pipeline')
  await loadMore(page, 'st-new').click()
  await page.locator('[data-column-id="st-new"] [data-testid=load-more][aria-busy="true"]').waitFor()
  await page.getByRole('tab', { name: /On Market/ }).click()
  await page.locator('[data-column-id="st-m-new"]').waitFor()
  g.open()
  await page.waitForTimeout(300)
  assert.deepEqual(state.aborted, ['/api/v1/companies/' + CID + `/boards/${ACTIVE}/columns/st-new/cards/?cursor=p1`], 'the request was cancelled')
  assert.deepEqual(await cardIds(page), ['M1'], 'nothing from Active Leads lands on On Market')

  await page.getByRole('tab', { name: /Active Leads/ }).click()
  await page.locator('[data-column-id="st-new"]').waitFor()
  assert.deepEqual(await colCards(page, 'st-new'), range('N', 1, 50), 'no late cards on Active Leads either')
  assert.equal(await loadMore(page, 'st-new').textContent(), 'Load more · 70 more', 'not stuck loading')
  await context.close()
})

test('leaving the page while a page loads cancels it and updates nothing', async () => {
  const g = gate()
  const { context, page, state, errors } = await openApp({ views: { ...VIEWS, [ACTIVE]: BIG }, onPage: async (call) => { await g.promise; return pageOf(call) } })
  await signInTo(page, '/pipeline')
  await loadMore(page, 'handoff').click()
  await page.locator('[data-column-id="handoff"] [data-testid=load-more][aria-busy="true"]').waitFor()
  await page.getByRole('link', { name: 'Operations', exact: true }).first().click()
  await page.waitForURL((u) => u.pathname === '/transactions')
  await page.locator('[data-column-id="op-uc"]').waitFor()
  g.open()
  await page.waitForTimeout(300)
  assert.deepEqual(state.aborted, ['/api/v1/companies/' + CID + `/boards/${ACTIVE}/columns/handoff/cards/?cursor=h1`])
  assert.deepEqual(await cardIds(page), ['D2', 'D3'], 'the Operations board shows only its own cards')
  assert.deepEqual(errors, [])
  await context.close()
})

// --- D2.1d: search and filters -----------------------------------------------------------------

/** An Active Leads overview for one filtered query: New Leads holds `prefix`1.., the hand-off `prefix`H1... */
const fview = (prefix, { count = 1, n = count, cursor = null, hcount = 0, hn = hcount, hcursor = null } = {}) => ({
  ...VIEWS[ACTIVE], header_total: count + hcount, tabs: [{ ...salesTabs[0], count }, salesTabs[1]],
  columns: [
    { id: 'st-new', key: 'new_leads', name: 'New Leads', color: '#ec4899', position: 0, count, next_cursor: cursor, cards: run(prefix, 1, n) },
    { id: 'st-disc', key: 'discovery', name: 'Discovery', color: '#f59e0b', position: 1, count: 0, next_cursor: null, cards: [] },
    { id: 'st-pre', key: 'under_contract_pre_operation', name: 'Under Contract, Pre Operation', color: '#64748b', position: 6, count: 0, next_cursor: null, cards: [] },
  ],
  handoff: { ...VIEWS[ACTIVE].handoff, count: hcount, next_cursor: hcursor, cards: run(`${prefix}H`, 1, hn, escrow) },
})
/** onView answering by exact query string ('' = no filters falls through to VIEWS). */
const byQuery = (answers) => async (_board, _n, sp) => {
  const answer = answers[sp.toString()]
  if (typeof answer === 'function') return answer()
  return answer ? { status: 200, body: answer } : null
}
const until = async (check, what, ms = 5000) => {
  const end = Date.now() + ms
  while (!(await check())) {
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`)
    await new Promise((r) => setTimeout(r, 20))
  }
}
const searches = (state) => state.viewCalls.map((c) => c.search)
const searchBox = (page) => page.getByRole('textbox', { name: 'Search', exact: true })
const pick = async (page, pill, option) => {
  await page.getByRole('button', { name: new RegExp(`^${pill}`) }).click()
  await page.getByRole('checkbox', { name: option, exact: true }).click()
  await page.keyboard.press('Escape')
}

test('search is debounced, board-wide on the server, and clearing it restores the unfiltered board', async () => {
  const { context, page, state, errors } = await openApp({ onView: byQuery({ 'q=maple': fview('S', { count: 2 }) }) })
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()
  await searchBox(page).pressSequentially('maple', { delay: 40 })
  await page.locator('[data-card-id="S1"]').waitFor()
  await page.waitForTimeout(500)
  assert.deepEqual(searches(state), ['', '?q=maple'], 'one request for the whole word, none per keystroke')
  assert.deepEqual(await cardIds(page), ['S1', 'S2'], 'only what the server matched; no other column keeps unfiltered cards')
  assert.equal(await colCount(page, 'st-new'), '2', 'server count')
  assert.equal(await colCount(page, 'st-pre'), '0')
  assert.match(await page.locator('#content').innerText(), /2 leads/)
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['Active Leads2', 'On Market3'])

  await page.getByRole('button', { name: 'Clear search' }).click()
  await page.locator('[data-card-id="L1"]').waitFor()
  assert.equal(await searchBox(page).inputValue(), '')
  await until(() => searches(state).at(-1) === '', 'a fresh unfiltered overview (not the cached one)')
  assert.deepEqual(searches(state), ['', '?q=maple', ''])
  assert.deepEqual(await cardIds(page), ['L1', 'L2', 'L3', 'D1'])
  assert.deepEqual(errors, [])
  await context.close()
})

test('search past the backend limits is refused with a message, not truncated or sent', async () => {
  const long = 'x'.repeat(100)
  const { context, page, state } = await openApp({ onView: byQuery({ [`q=${long}`]: fview('X') }) })
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()
  await searchBox(page).fill(`${long}y`)
  const alert = page.getByRole('alert').filter({ hasText: 'Search is limited to 100 characters.' })
  await alert.waitFor()
  assert.equal(await searchBox(page).getAttribute('aria-invalid'), 'true')
  assert.equal(await searchBox(page).inputValue(), `${long}y`, 'the text is kept as typed')
  await page.waitForTimeout(500)
  assert.deepEqual(searches(state), [''], 'nothing sent')
  await searchBox(page).fill('a b c d e f g h i j k')
  await page.getByRole('alert').filter({ hasText: 'Search is limited to 10 words.' }).waitFor()
  await page.waitForTimeout(500)
  assert.deepEqual(searches(state), [''])
  await searchBox(page).fill(long)
  await page.locator('[data-card-id="X1"]').waitFor()
  assert.deepEqual(searches(state), ['', `?q=${long}`], 'exactly 100 characters is accepted')
  assert.equal(await alert.count(), 0)
  await context.close()
})

test('a slow older search can never replace a newer one', async () => {
  const g = gate()
  const { context, page, state } = await openApp({ onView: byQuery({ 'q=ma': async () => { await g.promise; return { status: 200, body: fview('OLD') } }, 'q=maple': fview('NEW') }) })
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()
  await searchBox(page).fill('ma')
  await until(() => searches(state).includes('?q=ma'), 'the first search')
  await searchBox(page).fill('maple')
  await page.locator('[data-card-id="NEW1"]').waitFor()
  g.open()
  await page.waitForTimeout(400)
  assert.deepEqual(await cardIds(page), ['NEW1'], 'the older answer is not drawn')
  assert.equal(await searchBox(page).inputValue(), 'maple')
  await context.close()
})

test('Temp: hot / warm / cold / none repeat the temperature parameter; clearing removes it', async () => {
  const { context, page, state } = await openApp({ onView: byQuery({ 'temperature=hot': fview('H'), 'temperature=hot&temperature=none': fview('HN', { count: 2 }) }) })
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()
  await page.getByRole('button', { name: 'Temp', exact: true }).click()
  assert.deepEqual(await page.getByRole('checkbox').evaluateAll((els) => els.map((e) => e.closest('label').innerText.trim())), ['Hot', 'Warm', 'Cold', 'None'])
  await page.getByRole('checkbox', { name: 'Hot', exact: true }).click()
  await page.locator('[data-card-id="H1"]').waitFor()
  await page.getByRole('checkbox', { name: 'None', exact: true }).click()
  await page.locator('[data-card-id="HN2"]').waitFor()
  assert.deepEqual(searches(state), ['', '?temperature=hot', '?temperature=hot&temperature=none'])
  await page.getByRole('button', { name: 'Clear', exact: true }).click()
  await page.keyboard.press('Escape')
  await page.locator('[data-card-id="L1"]').waitFor()
  await until(() => searches(state).at(-1) === '', 'a fresh unfiltered overview (not the cached one)')
  assert.equal(await page.getByRole('button', { name: 'Temp', exact: true }).count(), 1, 'no selection badge')
  await context.close()
})

test('Tags: options come from the tag list; ids repeat the tag parameter; clearing removes it', async () => {
  const { context, page, state } = await openApp({ onView: byQuery({ [`tag=${TAG_B}`]: fview('P'), [`tag=${TAG_A}&tag=${TAG_B}`]: fview('AB', { count: 2 }) }) })
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()
  await page.getByRole('button', { name: 'Tags', exact: true }).click()
  assert.deepEqual(await page.getByRole('checkbox').evaluateAll((els) => els.map((e) => e.closest('label').innerText.trim())), ['Motivated', 'Probate'], 'the server\'s tags, by name')
  await page.getByRole('checkbox', { name: 'Probate', exact: true }).click()
  await page.locator('[data-card-id="P1"]').waitFor()
  await page.getByRole('checkbox', { name: 'Motivated', exact: true }).click()
  await page.locator('[data-card-id="AB2"]').waitFor()
  assert.deepEqual(searches(state), ['', `?tag=${TAG_B}`, `?tag=${TAG_A}&tag=${TAG_B}`], 'UUIDs, never labels')
  await page.getByRole('button', { name: 'Clear', exact: true }).click()
  await page.keyboard.press('Escape')
  await page.locator('[data-card-id="L1"]').waitFor()
  await until(() => searches(state).at(-1) === '', 'a fresh unfiltered overview (not the cached one)')
  assert.equal(state.tagCalls, 1, 'the tag list is loaded once')
  await context.close()
})

test('Tags: a failed tag list says so and offers a retry; the board keeps working', async () => {
  const { context, page, state } = await openApp({ onTags: (n) => (n <= 2 ? { status: 503, body: { detail: 'Tags are resting.', code: 'error' } } : null) })
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()
  await until(() => state.tagCalls >= 2, 'the automatic retry')
  await page.getByRole('button', { name: 'Tags', exact: true }).click()
  const alert = page.getByRole('alert').filter({ hasText: "Tags couldn't be loaded." })
  await alert.waitFor()
  assert.match(await alert.innerText(), /Tags are resting\./)
  assert.equal(await page.getByRole('checkbox').count(), 0, 'no made-up options')
  await alert.getByRole('button', { name: 'Try again' }).click()
  await page.getByRole('checkbox', { name: 'Motivated', exact: true }).waitFor()
  assert.deepEqual(await cardIds(page), ['L1', 'L2', 'L3', 'D1'])
  await context.close()
})

test('Date lead created: local-midnight bounds with the offset, end exclusive; Clear removes both', async () => {
  const day = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(d)
  const today = day(new Date())
  const shift = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
  const { context, page, state } = await openApp({ timezoneId: 'Asia/Karachi', onView: async (_b, _n, sp) => (sp.has('created_after') ? { status: 200, body: fview(`D${state.viewCalls.length}`) } : null) })
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()
  await page.getByRole('button', { name: 'Date lead created', exact: true }).click()
  await page.getByRole('combobox', { name: 'Date lead created' }).selectOption('today')
  await until(() => (searches(state).at(-1) ?? '').includes('created_after'), 'the date query')
  const todayCall = new URLSearchParams(state.viewCalls.at(-1).search)
  assert.equal(todayCall.get('created_after'), `${today}T00:00:00.000+05:00`, 'inclusive local midnight, offset kept')
  assert.equal(todayCall.get('created_before'), `${shift(today, 1)}T00:00:00.000+05:00`, 'exclusive: the next local midnight')
  assert.match(state.viewCalls.at(-1).search, /created_after=[^&]*%2B05%3A00/, 'the + of the offset is encoded')

  await page.getByRole('combobox', { name: 'Date lead created' }).selectOption('yesterday')
  await until(() => new URLSearchParams(state.viewCalls.at(-1).search).get('created_before') === `${today}T00:00:00.000+05:00`, 'yesterday')
  assert.equal(new URLSearchParams(state.viewCalls.at(-1).search).get('created_after'), `${shift(today, -1)}T00:00:00.000+05:00`)

  await page.getByRole('button', { name: 'Clear', exact: true }).click()
  await page.keyboard.press('Escape')
  await page.locator('[data-card-id="L1"]').waitFor()
  await until(() => searches(state).at(-1) === '', 'a fresh unfiltered overview (not the cached one)')
  await context.close()
})

test('filters combine; a change reloads the overview and resets every column, cursors included', async () => {
  const A = 'q=oak'
  const B = 'q=oak&temperature=hot'
  const pages = {
    [`st-new|a1|${A}`]: { count: 60, cards: run('A', 51, 10), next_cursor: null },
    [`handoff|ah1|${A}`]: { count: 3, cards: run('AH', 3, 1, escrow), next_cursor: null },
    [`st-new|b1|${B}`]: { count: 55, cards: run('B', 51, 5), next_cursor: null },
  }
  const onPage = (call) => {
    const sp = new URLSearchParams(call.search)
    sp.delete('cursor')
    const page = pages[`${call.column}|${call.cursor}|${sp.toString()}`]
    return page && { status: 200, body: { board_id: call.boardId, column: call.column, ...page } }
  }
  const { context, page, state, errors } = await openApp({
    onView: byQuery({ [A]: fview('A', { count: 60, n: 50, cursor: 'a1', hcount: 3, hn: 2, hcursor: 'ah1' }), [B]: fview('B', { count: 55, n: 50, cursor: 'b1' }) }),
    onPage,
  })
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()

  // Query A, then a page of New Leads and of the hand-off, each with A's cursor and A's filters.
  await searchBox(page).fill('oak')
  await page.locator('[data-card-id="A1"]').waitFor()
  await loadMore(page, 'st-new').click()
  await page.locator('[data-card-id="A60"]').waitFor()
  await loadMore(page, 'handoff').click()
  await page.locator('[data-card-id="AH3"]').waitFor()
  assert.equal(await colCount(page, 'st-new'), '60')

  // Query B: a fresh overview; nothing of A survives, and the next page uses B's cursor.
  await pick(page, 'Temp', 'Hot')
  await page.locator('[data-card-id="B1"]').waitFor()
  const ids = await cardIds(page)
  assert.deepEqual(ids, range('B', 1, 50), 'only B\'s overview cards: no A cards, no A hand-off cards')
  assert.equal(await loadMore(page, 'st-new').textContent(), 'Load more · 5 more', 'B\'s cursor and count')
  assert.equal(await loadMore(page, 'handoff').count(), 0, 'the hand-off follows B too')
  await loadMore(page, 'st-new').click()
  await page.locator('[data-card-id="B55"]').waitFor()
  assert.deepEqual(await colCards(page, 'st-new'), range('B', 1, 55))
  assert.equal(await colCount(page, 'st-new'), '55', 'the server count after filtering and paging')
  assert.deepEqual(state.pageCalls.map((c) => c.search), ['?q=oak&cursor=a1', '?q=oak&cursor=ah1', '?q=oak&temperature=hot&cursor=b1'], 'each cursor with the query it came from')
  assert.deepEqual(searches(state), ['', '?q=oak', '?q=oak&temperature=hot'])

  // Clear everything: the unfiltered board, from its own overview.
  await page.getByRole('button', { name: 'Clear filters', exact: true }).click()
  await page.locator('[data-card-id="L1"]').waitFor()
  assert.equal(await searchBox(page).inputValue(), '')
  assert.deepEqual(await cardIds(page), ['L1', 'L2', 'L3', 'D1'])
  assert.equal(await loadMore(page, 'st-new').textContent(), 'Load more · 118 more')
  assert.equal(await page.getByRole('button', { name: 'Clear filters', exact: true }).count(), 0)
  assert.deepEqual(errors, [])
  await context.close()
})

test('a page still loading for the old query is cancelled by a filter change and appends nothing', async () => {
  const g = gate()
  const { context, page, state } = await openApp({
    onView: byQuery({ 'q=oak': fview('A', { count: 60, n: 50, cursor: 'a1' }), 'q=oak&temperature=cold': fview('C', { count: 50, n: 50 }) }),
    onPage: async (call) => { await g.promise; return { status: 200, body: { board_id: call.boardId, column: call.column, count: 60, cards: run('A', 51, 10), next_cursor: null } } },
  })
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()
  await searchBox(page).fill('oak')
  await page.locator('[data-card-id="A1"]').waitFor()
  await loadMore(page, 'st-new').click()
  await page.locator('[data-column-id="st-new"] [data-testid=load-more][aria-busy="true"]').waitFor()
  await pick(page, 'Temp', 'Cold')
  await page.locator('[data-card-id="C1"]').waitFor()
  g.open()
  await page.waitForTimeout(400)
  assert.deepEqual(state.aborted, [`/api/v1/companies/${CID}/boards/${ACTIVE}/columns/st-new/cards/?q=oak&cursor=a1`], 'the old page was cancelled')
  assert.deepEqual(await colCards(page, 'st-new'), range('C', 1, 50), 'no A cards appended to the new query')
  assert.equal(await loadMore(page, 'st-new').count(), 0, 'C has no cursor: nothing of A\'s left')
  await context.close()
})

test('rapid filter changes: the latest choice wins even when an earlier overview answers later', async () => {
  const g = gate()
  const { context, page, state } = await openApp({
    onView: byQuery({ 'temperature=hot': async () => { await g.promise; return { status: 200, body: fview('HOT') } }, 'temperature=hot&temperature=warm': fview('HW') }),
  })
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()
  await page.getByRole('button', { name: 'Temp', exact: true }).click()
  await page.getByRole('checkbox', { name: 'Hot', exact: true }).click()
  await until(() => searches(state).includes('?temperature=hot'), 'the first overview')
  await page.getByRole('checkbox', { name: 'Warm', exact: true }).click()
  await page.locator('[data-card-id="HW1"]').waitFor()
  g.open()
  await page.waitForTimeout(400)
  assert.deepEqual(await cardIds(page), ['HW1'], 'the older overview is never drawn')
  await context.close()
})

test('no matches is not an error: it says so and offers Clear filters', async () => {
  const { context, page } = await openApp({ onView: byQuery({ 'q=zzz': fview('Z', { count: 0 }) }) })
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()
  await searchBox(page).fill('zzz')
  await page.getByText('No leads match these filters.').waitFor()
  assert.equal(await page.getByRole('alert').count(), 0, 'not an error')
  assert.deepEqual(await cardIds(page), [])
  assert.equal(await colCount(page, 'st-new'), '0')
  await page.getByRole('status').filter({ hasText: 'No leads match these filters.' }).getByRole('button', { name: 'Clear filters' }).click()
  await page.locator('[data-card-id="L1"]').waitFor()
  assert.equal(await searchBox(page).inputValue(), '')
  await context.close()
})

test('filters stay across tabs of one page and start empty on the other page', async () => {
  const { context, page, state } = await openApp({ onView: byQuery({ 'q=oak': fview('A') }) })
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()
  await searchBox(page).fill('oak')
  await page.locator('[data-card-id="A1"]').waitFor()
  await page.getByRole('tab', { name: /On Market/ }).click()
  await until(() => state.viewCalls.some((c) => c.boardId === MARKET), 'the On Market overview')
  assert.deepEqual(state.viewCalls.filter((c) => c.boardId === MARKET).map((c) => c.search), ['?q=oak'], 'the same search on the other board')
  await page.getByRole('link', { name: 'Operations', exact: true }).first().click()
  await page.locator('[data-column-id="op-uc"]').waitFor()
  assert.equal(await searchBox(page).inputValue(), '')
  assert.deepEqual(state.viewCalls.filter((c) => c.boardId === OPS_UC).map((c) => c.search), [''], 'Operations starts unfiltered')
  await context.close()
})

test('back to an earlier query: a fresh overview, and pages loaded on the earlier visit do not come back', async () => {
  const g = gate() // holds the second q=oak overview, so the cached one stays on screen meanwhile
  let oak = 0
  const { context, page, state } = await openApp({
    onView: byQuery({
      'q=oak': async () => { oak += 1; if (oak > 1) await g.promise; return { status: 200, body: fview('A', { count: 60, n: 50, cursor: 'a1' }) } },
      'q=oak&temperature=hot': fview('B'),
    }),
    onPage: (call) => ({ status: 200, body: { board_id: call.boardId, column: call.column, count: 60, cards: run('A', 51, 10), next_cursor: null } }),
  })
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()
  await searchBox(page).fill('oak')
  await page.locator('[data-card-id="A1"]').waitFor()
  await loadMore(page, 'st-new').click()
  await page.locator('[data-card-id="A60"]').waitFor()
  await pick(page, 'Temp', 'Hot')
  await page.locator('[data-card-id="B1"]').waitFor()
  await pick(page, 'Temp', 'Hot') // unchecked: back to q=oak alone
  await page.locator('[data-card-id="A1"]').waitFor()
  await until(() => searches(state).filter((x) => x === '?q=oak').length === 2, 'a fresh q=oak overview')
  await page.waitForTimeout(200) // the cached overview, while the fresh one is held
  assert.equal(await page.locator('[data-card-id="A51"]').count(), 0, 'the earlier visit\'s page is gone, even from the cached overview')
  assert.equal(await loadMore(page, 'st-new').textContent(), 'Load more · 10 more', 'starting over from the overview\'s cursor')
  assert.deepEqual(searches(state), ['', '?q=oak', '?q=oak&temperature=hot', '?q=oak'])
  g.open()
  await page.waitForTimeout(300)
  assert.deepEqual(await colCards(page, 'st-new'), range('A', 1, 50))
  await context.close()
})
