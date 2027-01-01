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
/** A stage of GET boards/ as StageSerializer shapes it (manual_move: false only for AI-only columns). */
const stageItem = (id, key, name, position, over = {}) => ({ id, key, name, position, color: '', built_in: true, is_protected: false, is_active: true, manual_move: true, move_restriction: null, ...over })
// D1a-2b: move_restriction exactly as the backend sends it for its three restricted stages.
const AI_ONLY = (name) => ({ manual_move: false, move_restriction: { kind: 'automation_only', code: 'stage_automation_only', gate: null, detail: `Leads enter ${name} through automation only.` } })
const HOLD_DETAIL = 'Moves into Under Contract, Pre Operation are refused while Pre-Operation hold is off.'
const HELD = { move_restriction: { kind: 'operational_hold', code: 'pre_operation_hold_off', gate: 'pre_operation_hold', detail: HOLD_DETAIL } }
const boardItem = (id, key, name, kind, position, stages = []) => ({ id, key, name, kind, position, built_in: true, is_active: true, stages })
// The backend's order: kind, then position (operations first). Stage ids match VIEWS.
const BOARDS = [
  boardItem(OPS_UC, 'under_contract', 'Under Contract', 'operations', 4, [stageItem('op-uc', 'under_contract', 'Under Contract', 0), stageItem('op-esc', 'in_escrow', 'In Escrow', 7)]),
  boardItem(OPS_CLOSED, 'closed', 'Closed', 'operations', 6, [stageItem('op-closed', 'closed', 'Closed', 0)]),
  boardItem(MARKET, 'on_market', 'On Market', 'sales', 1, [stageItem('st-m-new', 'new_leads', 'Market New Leads', 0)]),
  boardItem(ACTIVE, 'active_leads', 'Active Leads', 'sales', 0, [
    stageItem('st-new', 'new_leads', 'New Leads', 0), stageItem('st-disc', 'discovery', 'Discovery', 1),
    stageItem('st-pre', 'under_contract_pre_operation', 'Under Contract, Pre Operation', 6, HELD),
  ]),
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

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type, accept', 'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS' }
/** The member's permissions as GET /companies/{id}/me/ reports them (default: view only, so no moves). */
const VIEW_ONLY = { 'leads.view': 'all' }

const TAG_A = 'aaaaaaaa-0000-4000-8000-00000000000a'
const TAG_B = 'aaaaaaaa-0000-4000-8000-00000000000b'
const tagItem = (id, name) => ({ id, name, color: '', usage_count: 1, created_at: '2026-12-01T10:00:00Z', updated_at: '2026-12-01T10:00:00Z' })
const TAGS = [tagItem(TAG_A, 'Motivated'), tagItem(TAG_B, 'Probate')]

/**
 * One fake backend per test: `views` answers board views, `onView(boardId, n, searchParams)` can
 * override (errors, delays, filtered answers); `onTags(n)` overrides the tag list.
 */
async function openApp(opts = {}) {
  const state = {
    calls: [], viewCalls: [], pageCalls: [], tagCalls: 0, boardListCalls: 0, refreshCalls: 0, moveCalls: [], leadCalls: [], aborted: [], unexpected: [],
    // offline: every request fails at the network (page.route still answers under context.setOffline).
    offline: false, failedOffline: [],
    boards: opts.boards ?? BOARDS, views: opts.views ?? VIEWS, onView: opts.onView ?? null, onPage: opts.onPage ?? null, onTags: opts.onTags ?? null,
    onMove: opts.onMove ?? null, onLead: opts.onLead ?? null,
    // D2.2c: GET move-forms/ (`onForms(n)` may answer instead of `moveForms`).
    formCalls: 0, moveForms: opts.moveForms ?? null, onForms: opts.onForms ?? null,
    // D2.3b-2: expense writes (`onExpense(call, n)` answers; none: 404).
    expenseCalls: [], onExpense: opts.onExpense ?? null,
    // D2.3b-1: PATCH leads/{id}/acquisitions/ and leads/{id}/deals/{deal}/ (`onDealEdit(call, n)` answers; none: 404).
    dealEditCalls: [], onDealEdit: opts.onDealEdit ?? null,
    // D2.4a-1: .../leads/{id}/notes/[{note}/] (`onNotes(call, n)` answers or returns 'drop'; none: an empty first page, writes 404).
    noteCalls: [], onNotes: opts.onNotes ?? null,
    // D2.4b-1: lead tag writes.
    leadTagCalls: [], onLeadTag: opts.onLeadTag ?? null,
  }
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
    if (state.offline) { state.failedOffline.push(`${req.method()} ${p}`); return route.abort('internetdisconnected').catch(() => {}) }
    state.calls.push(`${req.method()} ${p}${url.search}`)
    // A request the page has cancelled can no longer be answered: ignore that.
    const reply = (status, body, headers = {}) => route.fulfill({ status, headers: { ...cors, 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) }).catch(() => {})
    if (p === '/api/v1/auth/login/') return reply(200, { access: 'ACCESS', refresh: 'REFRESH' })
    if (p === '/api/v1/auth/refresh/') {
      state.refreshCalls += 1
      const custom = opts.onRefresh ? await opts.onRefresh(state.refreshCalls) : null // D1a-1: session expiry
      if (custom) return reply(custom.status, custom.body)
      return reply(200, { access: opts.refreshAccess ?? 'ACCESS', refresh: 'REFRESH' }) // a page reload restores the session
    }
    if (p === '/api/v1/auth/me/') return reply(200, { id: 'u1', email: 'a@example.com', first_name: 'Ava', last_name: 'Test', full_name: 'Ava Test', phone: '', email_verified: true, created_at: '2026-01-01T00:00:00Z', last_login: null })
    if (p === '/api/v1/auth/me/workspaces/') return reply(200, [{ id: CID, name: 'Test Co', slug: 'test-co', status: 'active', timezone: 'UTC' }])
    if (p === `/api/v1/companies/${CID}/me/`) return reply(200, { company: { id: CID, name: 'Test Co', slug: 'test-co', status: 'active', timezone: 'UTC' }, membership: opts.membership ?? { id: 'm-1', access_level: 'admin', joined_at: null }, permissions: opts.permissions ?? VIEW_ONLY })
    if (p === `/api/v1/companies/${CID}/boards/`) { state.boardListCalls += 1; return reply(200, state.boards) }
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
    // D2.2b: POST leads/{id}/move/ and GET leads/{id}/. `onMove` may answer, hold, or return 'drop' (no answer: a network failure).
    const move = new RegExp(`^/api/v1/companies/${CID}/leads/([^/]+)/move/$`).exec(p)
    if (move && req.method() === 'POST') {
      const call = { leadId: decodeURIComponent(move[1]), body: req.postDataJSON(), auth: req.headers().authorization }
      state.moveCalls.push(call)
      const answer = state.onMove ? await state.onMove(call, state.moveCalls.length) : null
      if (answer === 'drop') return route.abort('connectionfailed').catch(() => {})
      return answer ? reply(answer.status, answer.body, answer.headers) : reply(404, { detail: 'No such lead.', code: 'lead_not_found' })
    }
    if (p === `/api/v1/companies/${CID}/move-forms/` && req.method() === 'GET') {
      state.formCalls += 1
      const custom = state.onForms ? await state.onForms(state.formCalls) : null
      if (custom) return reply(custom.status, custom.body)
      return state.moveForms ? reply(200, state.moveForms) : reply(404, { detail: 'Not found.', code: 'not_found' })
    }
    // D2.3b-2: .../leads/{id}/deals/{deal}/expenses/[{expense}/]
    const expense = new RegExp(`^/api/v1/companies/${CID}/leads/([^/]+)/deals/([^/]+)/expenses/(?:([^/]+)/)?$`).exec(p)
    if (expense) {
      const call = {
        method: req.method(), leadId: decodeURIComponent(expense[1]), dealId: decodeURIComponent(expense[2]), expenseId: expense[3] ? decodeURIComponent(expense[3]) : null,
        search: url.search, body: req.method() === 'POST' || req.method() === 'PATCH' ? req.postDataJSON() : null,
      }
      state.expenseCalls.push(call)
      const answer = state.onExpense ? await state.onExpense(call, state.expenseCalls.length) : null
      if (answer === 'drop') return route.abort('connectionfailed').catch(() => {})
      return answer ? reply(answer.status, answer.body) : reply(404, { detail: 'Not found.', code: 'not_found' })
    }
    // D2.4b-1: PUT / DELETE .../leads/{id}/tags/{tag}/ (`onLeadTag(call, n)` answers or returns 'drop'; none: 404).
    const leadTag = new RegExp(`^/api/v1/companies/${CID}/leads/([^/]+)/tags/([^/]+)/$`).exec(p)
    if (leadTag) {
      const call = { method: req.method(), leadId: decodeURIComponent(leadTag[1]), tagId: decodeURIComponent(leadTag[2]), body: req.postData() }
      state.leadTagCalls.push(call)
      const answer = state.onLeadTag ? await state.onLeadTag(call, state.leadTagCalls.length) : null
      if (answer === 'drop') return route.abort('connectionfailed').catch(() => {})
      return answer ? reply(answer.status, answer.body) : reply(404, { detail: 'Not found.', code: 'not_found' })
    }
    // D2.4a-1: team notes.
    const notesMatch = new RegExp(`^/api/v1/companies/${CID}/leads/([^/]+)/notes/(?:([^/]+)/)?$`).exec(p)
    if (notesMatch) {
      const call = {
        method: req.method(), leadId: decodeURIComponent(notesMatch[1]), noteId: notesMatch[2] ? decodeURIComponent(notesMatch[2]) : null,
        search: url.searchParams, body: req.method() === 'POST' || req.method() === 'PATCH' ? req.postDataJSON() : null,
      }
      state.noteCalls.push(call)
      const answer = state.onNotes ? await state.onNotes(call, state.noteCalls.length) : null
      if (answer === 'drop') return route.abort('connectionfailed').catch(() => {})
      if (answer && answer.status === 204) return route.fulfill({ status: 204, headers: cors }).catch(() => {})
      if (answer) return reply(answer.status, answer.body)
      return req.method() === 'GET' && !call.noteId ? reply(200, { count: 0, next: null, previous: null, results: [] }) : reply(404, { detail: 'Not found.', code: 'not_found' })
    }
    const acq = new RegExp(`^/api/v1/companies/${CID}/leads/([^/]+)/acquisitions/$`).exec(p)
    const dealEdit = new RegExp(`^/api/v1/companies/${CID}/leads/([^/]+)/deals/([^/]+)/$`).exec(p)
    if ((acq || dealEdit) && req.method() === 'PATCH') {
      const call = { kind: acq ? 'acquisitions' : 'deal', leadId: decodeURIComponent((acq ?? dealEdit)[1]), dealId: dealEdit ? decodeURIComponent(dealEdit[2]) : null, body: req.postDataJSON() }
      state.dealEditCalls.push(call)
      const answer = state.onDealEdit ? await state.onDealEdit(call, state.dealEditCalls.length) : null
      return answer ? reply(answer.status, answer.body) : reply(404, { detail: 'Not found.', code: 'not_found' })
    }
    const lead = new RegExp(`^/api/v1/companies/${CID}/leads/([^/]+)/$`).exec(p)
    if (lead && req.method() === 'GET') {
      const call = { leadId: decodeURIComponent(lead[1]) }
      state.leadCalls.push(call)
      const answer = state.onLead ? await state.onLead(call, state.leadCalls.length) : null
      return answer ? reply(answer.status, answer.body) : reply(404, { detail: 'No such lead.', code: 'lead_not_found' })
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

  // D1a-1: a card opens the API-backed lead page for that lead id, never the mock lead page.
  await jane.click()
  await page.waitForURL((u) => u.pathname === '/leads/L1')
  await page.getByTestId('lead-notice').waitFor() // this fake backend has no lead L1: 404
  assert.equal(await page.getByRole('heading', { name: 'Lead not found' }).count(), 1)
  assert.equal(await page.getByRole('tablist', { name: 'Lead sections' }).count(), 0, 'no demo lead page')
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

test('API mode: /leads/:id never shows a demo lead; an unknown id is "Lead not found" from the server, with links back to the boards', async () => {
  const { context, page, state, errors } = await openApp()
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()

  // ld_0001 is a real demo lead id: in demo mode it opens a full lead page. In API mode the server decides.
  await page.goto(`${BASE}/leads/ld_0001`)
  await page.getByRole('heading', { name: 'Lead not found' }).waitFor()
  assert.equal(await page.getByRole('tablist', { name: 'Lead sections' }).count(), 0, 'no demo lead page')
  for (const name of ['Deal', 'Conversation', 'Tools']) assert.equal(await page.getByRole('tab', { name, exact: true }).count(), 0)
  assert.doesNotMatch(await page.locator('#content').innerText(), /Reset demo data/)
  assert.deepEqual(state.leadCalls, [{ leadId: 'ld_0001' }], 'one read of that id, in the signed-in company (no retry for a 404)')
  assert.ok(state.calls.includes(`GET /api/v1/companies/${CID}/leads/ld_0001/`))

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

// --- D2.2b: stage moves --------------------------------------------------------------------------

const EDITOR = { 'leads.view': 'all', 'leads.edit': true }
const NEW = ref('st-new', 'new_leads', 'New Leads')
const DISC = ref('st-disc', 'discovery', 'Discovery')
/** A lead detail exactly as LeadDetailSerializer shapes it (the move's 200 answer and GET leads/{id}/). */
const leadDetail = (id, number, stage, version) => ({
  id, number, board: ref(ACTIVE, 'active_leads', 'Active Leads'), stage, stage_entered_at: '2026-12-30T10:00:00Z', temperature: '', channel: null, vendor: null, source: null,
  asking_price: null, last_offer: null, arv: null, cash_mao: null, rehab_estimate: null, novation_mao: null, list_price: null,
  contacts: [], properties: [], seats: [], tags: [], created_by_id: null, version, archived_at: null, created_at: '2026-12-01T10:00:00Z', updated_at: '2026-12-30T10:00:00Z',
})
/** Active Leads after L1 moved to Discovery, as the server would count it (118: someone else moved one too). */
const AFTER = {
  ...VIEWS[ACTIVE], header_total: 174,
  columns: [
    { ...VIEWS[ACTIVE].columns[0], count: 118, cards: [VIEWS[ACTIVE].columns[0].cards[1]] },
    { ...VIEWS[ACTIVE].columns[1], count: 1, cards: [card('L1', 1042, { name: 'Jane Doe', stage: DISC, version: 4 })] },
    VIEWS[ACTIVE].columns[2],
  ],
}
const MOVED = { status: 200, body: leadDetail('L1', 1042, DISC, 4) }
const UNRESOLVED_RE = /^The move outcome is still unknown\. This lead remains locked until its current state can be confirmed\.$/
const toastText = (page) => page.locator('div.fixed[aria-live="polite"]').innerText()
const draggables = (page) => page.locator('[aria-roledescription="draggable"]').evaluateAll((els) => els.map((e) => e.dataset.cardId))
const pending = (page) => page.locator('[data-pending="true"]').evaluateAll((els) => els.map((e) => e.dataset.cardId))
const crmStore = (page) => page.evaluate(() => localStorage.getItem('crm-store'))

/** Keyboard drag (dnd-kit): Space picks the card up, each Right goes one stage column on, Space drops. */
async function keyboardMove(page, cardId, rights) {
  await page.locator(`[data-card-id="${cardId}"]`).focus()
  await page.keyboard.press('Space')
  await page.waitForTimeout(120)
  for (let i = 0; i < rights; i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(120) }
  await page.keyboard.press('Space')
  await page.waitForTimeout(120)
}

/** Pointer drag from a card to the middle of a column. */
async function pointerMove(page, cardId, columnId) {
  const from = await page.locator(`[data-card-id="${cardId}"]`).boundingBox()
  const to = await page.locator(`[data-column-id="${columnId}"]`).boundingBox()
  await page.mouse.move(from.x + from.width / 2, from.y + 15)
  await page.mouse.down()
  await page.mouse.move(from.x + from.width / 2 + 12, from.y + 15, { steps: 3 })
  await page.mouse.move(to.x + to.width / 2, to.y + 120, { steps: 12 })
  await page.mouse.up()
  await page.waitForTimeout(120)
}

/** A fake backend whose Active Leads overview is AFTER once the move has been answered with 200. */
function movingApp(onMove, extra = {}) {
  const box = { moved: false }
  const app = openApp({
    permissions: EDITOR,
    onView: async (boardId) => (boardId === ACTIVE && box.moved ? { status: 200, body: AFTER } : null),
    onMove: async (call, n) => {
      const answer = await onMove(call, n)
      if (answer && answer.status === 200) box.moved = true
      return answer
    },
    ...extra,
  })
  return { app, box }
}

test('D2.2b a card moves to another stage: shown at once, sent once, then the server board replaces the overlay', async () => {
  const g = gate()
  const { app } = movingApp(async () => { await g.promise; return MOVED })
  const { context, page, state, errors } = await app
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  const demoBefore = await crmStore(page)
  assert.deepEqual(await draggables(page), ['L1', 'L2', 'L3'], 'stage cards are draggable; the hand-off card is not')

  await keyboardMove(page, 'L1', 1)
  await page.locator('[data-column-id="st-disc"] [data-card-id="L1"][data-pending="true"]').waitFor()
  assert.deepEqual(await colCards(page, 'st-new'), ['L2'], 'gone from its source at once')
  assert.deepEqual([await colCount(page, 'st-new'), await colCount(page, 'st-disc')], ['119', '1'], 'counts moved by one')
  assert.equal(await page.locator('[data-column-id="st-disc"]').getByText('No leads in this stage').count(), 0)
  assert.deepEqual(state.moveCalls, [{ leadId: 'L1', body: { expected_version: 3, board: ACTIVE, stage: 'st-disc' }, auth: 'Bearer ACCESS' }], 'card version, current board, target stage; no reason')
  assert.equal(state.viewCalls.length, 1, 'nothing refetched before the answer')

  g.open()
  await until(async () => (await colCount(page, 'st-new')) === '118', 'the server counts after the refetch')
  assert.deepEqual(await colCards(page, 'st-new'), ['L2'])
  assert.deepEqual(await colCards(page, 'st-disc'), ['L1'])
  assert.deepEqual(await pending(page), [], 'settled')
  assert.match(await page.locator('#content').innerText(), /174 leads/, 'the server header total')
  await until(async () => /Moved to Discovery/.test(await toastText(page)), 'the success message')
  assert.deepEqual(state.viewCalls.map((c) => c.boardId), [ACTIVE, ACTIVE], 'one refetch of the board view')
  assert.equal(state.moveCalls.length, 1)
  assert.deepEqual(await draggables(page), ['L2', 'L1', 'L3'], 'movable again once settled')
  assert.equal(await crmStore(page), demoBefore, 'API mode never writes the demo CRM store')
  assert.deepEqual(state.unexpected, [])
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.2b a pointer drag works too; a 400 rolls the card back and shows the server detail without a refetch', async () => {
  const { app } = movingApp(async () => ({ status: 400, body: { detail: 'That board or stage is deactivated.', code: 'stage_inactive' } }))
  const { context, page, state, errors } = await app
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L2"]').waitFor()
  await pointerMove(page, 'L2', 'st-disc')
  await until(async () => /That board or stage is deactivated\./.test(await toastText(page)), 'the server detail')
  assert.deepEqual(state.moveCalls.map((c) => c.body), [{ expected_version: 3, board: ACTIVE, stage: 'st-disc' }])
  assert.deepEqual(await colCards(page, 'st-new'), ['L1', 'L2'], 'back in its place, server order')
  assert.deepEqual(await colCards(page, 'st-disc'), [])
  assert.deepEqual([await colCount(page, 'st-new'), await colCount(page, 'st-disc')], ['120', '0'])
  assert.deepEqual(await pending(page), [])
  assert.equal(state.viewCalls.length, 1)
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.2b 403: rolled back, a permission message, and no more dragging for the session', async () => {
  const { app } = movingApp(async () => ({ status: 403, body: { detail: 'You do not have permission to perform this action.' } }))
  const { context, page, state } = await app
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  await keyboardMove(page, 'L1', 1)
  await until(async () => /You don't have permission to move leads\./.test(await toastText(page)), 'the permission message')
  assert.deepEqual(await colCards(page, 'st-new'), ['L1', 'L2'])
  await until(async () => (await draggables(page)).length === 0, 'drag and drop withdrawn')
  await keyboardMove(page, 'L2', 1)
  await page.getByRole('tab', { name: /On Market/ }).click()
  await page.locator('[data-card-id="M1"]').waitFor()
  assert.deepEqual(await draggables(page), [], 'not on another board of the session either')
  assert.equal(state.moveCalls.length, 1, 'nothing more was sent')
  await context.close()
})

test('D2.2b 404 lead_not_found refreshes the views; 404 stage_not_found also refreshes the board list', async () => {
  for (const [code, lists] of [['lead_not_found', 1], ['stage_not_found', 2]]) {
    const { app } = movingApp(async () => ({ status: 404, body: { detail: 'Gone.', code } }))
    const { context, page, state } = await app
    await signInTo(page, '/pipeline')
    await page.locator('[data-card-id="L1"]').waitFor()
    await keyboardMove(page, 'L1', 1)
    await until(async () => state.viewCalls.length === 2, `${code}: a refetch`)
    await until(async () => /no longer available\. The board was refreshed\./.test(await toastText(page)), `${code}: message`)
    assert.deepEqual(await colCards(page, 'st-new'), ['L1', 'L2'], `${code}: rolled back`)
    await until(async () => state.boardListCalls === lists, `${code}: board list fetched ${lists} time(s)`)
    assert.equal(state.moveCalls.length, 1)
    await context.close()
  }
})

test('D2.2b version_conflict: rolled back, the board refetched, the user asked to try again; nothing resent', async () => {
  const { app } = movingApp(async () => ({ status: 409, body: { detail: 'The lead was changed by someone else. Reload it and try again.', code: 'version_conflict', current_version: 5 } }))
  const { context, page, state } = await app
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  await keyboardMove(page, 'L1', 1)
  await until(async () => /Someone else changed this lead\. The board was refreshed — try the move again\./.test(await toastText(page)), 'the conflict message')
  await until(async () => state.viewCalls.length === 2, 'a refetch')
  assert.deepEqual(await colCards(page, 'st-new'), ['L1', 'L2'])
  assert.equal(state.moveCalls.length, 1, 'no automatic retry with current_version')
  await context.close()
})

test('D2.2b gate refusals are never shown as moves: the requirements, or the server detail for the hold', async () => {
  const { app } = movingApp(async (call) => (call.body.stage === 'st-pre'
    ? { status: 409, body: { detail: 'Moves into Under Contract, Pre Operation are refused while Pre-Operation hold is off.', code: 'pre_operation_hold_off', gate: { key: 'pre_operation_hold', requires: [] } } }
    : { status: 409, body: { detail: 'This move needs a form that is not available yet, so the lead was not moved.', code: 'move_form_unavailable', gate: { key: 'offers_made', requires: ['deal_type', 'offer_amount'] } } }))
  const { context, page, state } = await app
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  await keyboardMove(page, 'L1', 1)
  await until(async () => /It requires: deal type, offer amount\./.test(await toastText(page)), 'the gate requirements')
  assert.match(await toastText(page), /^This move needs a form that is not available yet, so the lead was not moved\./)
  assert.deepEqual(await colCards(page, 'st-disc'), [], 'never shown in the target')
  assert.deepEqual([await colCount(page, 'st-new'), await colCount(page, 'st-disc')], ['120', '0'])

  await keyboardMove(page, 'L2', 2) // to Under Contract, Pre Operation
  await until(async () => /^Moves into Under Contract, Pre Operation are refused while Pre-Operation hold is off\.$/.test((await toastText(page)).trim()), 'the hold detail')
  assert.deepEqual(state.moveCalls.map((c) => c.body.stage), ['st-disc', 'st-pre'], 'the server decides: both were sent, both refused')
  assert.deepEqual(await colCards(page, 'st-pre'), ['L3'])
  assert.equal(state.viewCalls.length, 1, 'a gate refusal needs no refetch')
  await context.close()
})

test('D2.2b an unanswered POST is reconciled by reading the lead, never resent: moved, or unresolved (still locked)', async () => {
  // Moved: one read at the target with expected_version + 1.
  {
    let moved = false
    const { context, page, state } = await openApp({
      permissions: EDITOR,
      onView: async (boardId) => (boardId === ACTIVE && moved ? { status: 200, body: AFTER } : null),
      onMove: async () => { moved = true; return 'drop' },
      onLead: async () => ({ status: 200, body: leadDetail('L1', 1042, DISC, 4) }),
    })
    await signInTo(page, '/pipeline')
    await page.locator('[data-card-id="L1"]').waitFor()
    await keyboardMove(page, 'L1', 1)
    await until(async () => /Moved to Discovery \(confirmed after a connection problem\)/.test(await toastText(page)), 'confirmed by the read')
    assert.equal(state.moveCalls.length, 1, 'exactly one POST')
    assert.deepEqual(state.leadCalls, [{ leadId: 'L1' }], 'one read')
    await until(async () => (await pending(page)).length === 0 && (await colCount(page, 'st-new')) === '118', 'settled by the fresh overview')
    assert.deepEqual(await colCards(page, 'st-disc'), ['L1'])
    await context.close()
  }
  // Still at the source with the same version, twice: not declared failed; the lead stays locked.
  {
    const { context, page, state } = await openApp({
      permissions: EDITOR,
      onMove: async () => 'drop',
      onLead: async () => ({ status: 200, body: leadDetail('L1', 1042, NEW, 3) }),
    })
    await signInTo(page, '/pipeline')
    await page.locator('[data-card-id="L1"]').waitFor()
    await keyboardMove(page, 'L1', 1)
    await until(async () => UNRESOLVED_RE.test((await toastText(page)).trim()), 'unresolved', 8000)
    assert.equal(state.leadCalls.length, 2, 'read once more after a pause')
    assert.deepEqual(await colCards(page, 'st-new'), ['L1', 'L2'], 'shown where the server has it')
    assert.deepEqual(await colCards(page, 'st-disc'), [], 'never shown as moved')
    assert.deepEqual(await pending(page), ['L1'], 'still locked')
    assert.doesNotMatch(await toastText(page), /wasn't (moved|applied)/, 'not declared failed')
    await keyboardMove(page, 'L1', 1)
    assert.equal(state.moveCalls.length, 1, 'no second POST while unresolved')
    await context.close()
  }
})

test('D2.2b after a move the board starts over from the fresh overview: loaded pages collapse, no stale cursor', async () => {
  const after = {
    ...BIG,
    columns: [
      { ...BIG.columns[0], count: 119, next_cursor: 'p1b', cards: run('N', 2, 50) },
      { ...BIG.columns[1], count: 1, cards: [card('N1', 4999, { stage: DISC, version: 4 })] },
      BIG.columns[2],
    ],
  }
  let moved = false
  const { context, page, state } = await openApp({
    permissions: EDITOR, views: { ...VIEWS, [ACTIVE]: BIG },
    onView: async (boardId) => (boardId === ACTIVE && moved ? { status: 200, body: after } : null),
    onPage: (call) => (call.cursor === 'p1b' ? { status: 200, body: { board_id: call.boardId, column: call.column, count: 119, cards: run('N', 52, 50), next_cursor: 'p2b' } } : pageOf(call)),
    onMove: async () => { moved = true; return { status: 200, body: leadDetail('N1', 4999, DISC, 4) } },
  })
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()
  await loadMore(page, 'st-new').click()
  await page.locator('[data-card-id="N100"]').waitFor()
  await keyboardMove(page, 'N1', 1)
  await until(async () => (await colCount(page, 'st-new')) === '119' && (await pending(page)).length === 0, 'the fresh overview')
  assert.deepEqual(await colCards(page, 'st-new'), range('N', 2, 51), 'the loaded page is gone: the overview\'s first 50')
  assert.deepEqual(await colCards(page, 'st-disc'), ['N1'])
  assert.equal(await loadMore(page, 'st-new').textContent(), 'Load more · 69 more')
  await loadMore(page, 'st-new').click()
  await page.locator('[data-card-id="N101"]').waitFor()
  assert.deepEqual(state.pageCalls.map((c) => c.cursor), ['p1', 'p1b'], 'the fresh cursor, never the old one')
  const shown = await colCards(page, 'st-new')
  assert.equal(new Set(shown).size, shown.length, 'no duplicates')
  await context.close()
})

test('D2.2b a moving card cannot be moved again until its move and refresh settle', async () => {
  const g = gate()
  const { app } = movingApp(async () => { await g.promise; return MOVED })
  const { context, page, state } = await app
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  await keyboardMove(page, 'L1', 1)
  await page.locator('[data-card-id="L1"][data-pending="true"]').waitFor()
  assert.equal(await page.locator('[data-card-id="L1"]').getAttribute('aria-roledescription'), null, 'not draggable while pending')
  assert.equal(await page.locator('[data-card-id="L1"]').getAttribute('aria-busy'), 'true')
  await keyboardMove(page, 'L1', 1)
  await pointerMove(page, 'L1', 'st-pre')
  assert.equal(state.moveCalls.length, 1, 'no second request')
  g.open()
  await until(async () => (await pending(page)).length === 0, 'settled')
  assert.equal(await page.locator('[data-card-id="L1"]').getAttribute('aria-roledescription'), 'draggable')
  await context.close()
})

test('D2.2b the hand-off is neither a source nor a target, and dropping on the own column sends nothing', async () => {
  const { context, page, state } = await openApp({ permissions: EDITOR, onMove: async () => MOVED })
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="D1"]').waitFor()
  assert.equal(await page.locator('[data-card-id="D1"]').getAttribute('aria-roledescription'), null, 'hand-off cards are not draggable')
  assert.deepEqual(await page.locator('[data-drop-target="true"]').evaluateAll((els) => els.map((e) => e.dataset.columnId)), ['st-new', 'st-disc', 'st-pre'], 'no drop target on the hand-off')
  await keyboardMove(page, 'L3', 1) // the last stage column: the hand-off is not reachable
  await keyboardMove(page, 'L2', 0) // picked up and dropped on its own column: no reordering
  await pointerMove(page, 'L2', 'handoff')
  assert.equal(state.moveCalls.length, 0)
  assert.deepEqual(await colCards(page, 'st-new'), ['L1', 'L2'])
  assert.deepEqual(await colCards(page, 'handoff'), ['D1'])
  await context.close()
})

test('D2.2b without leads.edit the board stays read-only: no drag and drop at all', async () => {
  const { context, page, state } = await openApp() // view-only permissions
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  assert.deepEqual(await draggables(page), [])
  assert.equal(await page.locator('[data-drop-target]').count(), 0)
  await keyboardMove(page, 'L1', 1)
  assert.equal(state.moveCalls.length, 0)
  await context.close()
})

test('D2.2b switching boards while a move is pending: never shown on the other board; the refresh still happens', async () => {
  const g = gate()
  const { app } = movingApp(async () => { await g.promise; return MOVED })
  const { context, page, state, errors } = await app
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  await keyboardMove(page, 'L1', 1)
  await page.locator('[data-card-id="L1"][data-pending="true"]').waitFor()
  await page.getByRole('tab', { name: /On Market/ }).click()
  await page.locator('[data-card-id="M1"]').waitFor()
  assert.deepEqual(await cardIds(page), ['M1'], 'no overlay on another board')
  g.open()
  await until(async () => state.viewCalls.filter((c) => c.boardId === MARKET).length === 2, 'the open board refetched')
  await until(async () => /Moved to Discovery/.test(await toastText(page)), 'the outcome is reported')
  assert.deepEqual(await cardIds(page), ['M1'])
  await page.getByRole('tab', { name: /Active Leads/ }).click()
  await until(async () => (await colCount(page, 'st-new')) === '118' && (await pending(page)).length === 0, 'the fresh Active Leads overview')
  assert.deepEqual(await colCards(page, 'st-disc'), ['L1'])
  assert.equal(state.moveCalls.length, 1, 'the POST was neither aborted nor resent')
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.2b leaving the page while a move is pending: the move completes, views refresh, the outcome is reported', async () => {
  const g = gate()
  const { app } = movingApp(async () => { await g.promise; return MOVED })
  const { context, page, state, errors } = await app
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  await keyboardMove(page, 'L1', 1)
  await page.locator('[data-card-id="L1"][data-pending="true"]').waitFor()
  await page.getByRole('link', { name: 'Operations', exact: true }).first().click()
  await page.waitForURL((u) => u.pathname === '/transactions')
  await page.locator('[data-column-id="op-uc"]').waitFor()
  g.open()
  await until(async () => state.viewCalls.filter((c) => c.boardId === OPS_UC).length === 2, 'the Operations view refetched after the move')
  await until(async () => /Moved to Discovery/.test(await toastText(page)), 'the outcome is reported after unmount')
  await page.getByRole('link', { name: 'Sales', exact: true }).first().click()
  await page.waitForURL((u) => u.pathname === '/pipeline')
  await until(async () => (await colCount(page, 'st-new').catch(() => '')) === '118', 'the fresh Sales board')
  assert.deepEqual(await colCards(page, 'st-disc'), ['L1'])
  assert.deepEqual(await pending(page), [])
  assert.equal(state.moveCalls.length, 1)
  assert.deepEqual(errors, [])
  await context.close()
})

// --- D2.2b review fixes (M1 unmount, M2 reconciliation, M3 offline, Enter while dragging) ---------

test('D2.2b a move survives the board unmounting: on return it is still shown and locked, and no second POST goes out', async () => {
  const g = gate()
  const { app } = movingApp(async () => { await g.promise; return MOVED })
  const { context, page, state, errors } = await app
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  await keyboardMove(page, 'L1', 1)
  await page.locator('[data-column-id="st-disc"] [data-card-id="L1"][data-pending="true"]').waitFor()

  await page.getByRole('link', { name: 'Operations', exact: true }).first().click() // the Sales board unmounts
  await page.waitForURL((u) => u.pathname === '/transactions')
  await page.locator('[data-column-id="op-uc"]').waitFor()
  assert.equal(await page.locator('[data-card-id="L1"]').count(), 0, 'never shown on an Operations board')
  assert.deepEqual(await pending(page), [])

  await page.getByRole('link', { name: 'Sales', exact: true }).first().click() // mounts again before the answer
  await page.waitForURL((u) => u.pathname === '/pipeline')
  await page.locator('[data-column-id="st-disc"] [data-card-id="L1"][data-pending="true"]').waitFor()
  assert.deepEqual(await colCards(page, 'st-new'), ['L2'], 'still shown as moving')
  assert.deepEqual([await colCount(page, 'st-new'), await colCount(page, 'st-disc')], ['119', '1'])
  assert.equal(await page.locator('[data-card-id="L1"]').getAttribute('aria-roledescription'), null, 'still locked')
  await keyboardMove(page, 'L1', 1)
  await pointerMove(page, 'L1', 'st-pre')
  assert.equal(state.moveCalls.length, 1, 'no second POST')

  g.open()
  await until(async () => (await colCount(page, 'st-new')) === '118' && (await pending(page)).length === 0, 'settled after the answer')
  assert.deepEqual(await colCards(page, 'st-disc'), ['L1'])
  assert.equal(state.moveCalls.length, 1)
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.2b two cards move at once: each is shown, sent and settled on its own', async () => {
  const gates = { L1: gate(), L2: gate() }
  const moved = new Set()
  const both = (ids) => ({
    ...VIEWS[ACTIVE],
    columns: [
      { ...VIEWS[ACTIVE].columns[0], count: 120 - ids.size, cards: VIEWS[ACTIVE].columns[0].cards.filter((c) => !ids.has(c.id)) },
      { ...VIEWS[ACTIVE].columns[1], count: ids.size, cards: VIEWS[ACTIVE].columns[0].cards.filter((c) => ids.has(c.id)).map((c) => ({ ...c, stage: DISC, version: c.version + 1 })) },
      VIEWS[ACTIVE].columns[2],
    ],
  })
  const { context, page, state, errors } = await openApp({
    permissions: EDITOR,
    onView: async (boardId) => (boardId === ACTIVE && moved.size ? { status: 200, body: both(moved) } : null),
    onMove: async (call) => { await gates[call.leadId].promise; moved.add(call.leadId); return { status: 200, body: leadDetail(call.leadId, call.leadId === 'L1' ? 1042 : 1041, DISC, 4) } },
  })
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  await keyboardMove(page, 'L1', 1)
  await keyboardMove(page, 'L2', 1)
  await until(async () => (await pending(page)).length === 2, 'both moving')
  assert.deepEqual(await colCards(page, 'st-disc'), ['L1', 'L2'])
  assert.deepEqual([await colCount(page, 'st-new'), await colCount(page, 'st-disc')], ['118', '2'])
  assert.deepEqual(state.moveCalls.map((c) => [c.leadId, c.body.stage, c.body.expected_version]), [['L1', 'st-disc', 3], ['L2', 'st-disc', 3]])

  gates.L2.open()
  await until(async () => (await pending(page)).join() === 'L1', 'L2 settled, L1 still moving')
  assert.deepEqual(await colCards(page, 'st-disc'), ['L1', 'L2'], 'L1 still shown in its target')
  assert.deepEqual([await colCount(page, 'st-new'), await colCount(page, 'st-disc')], ['118', '2'], 'counts stay right across the refresh')
  gates.L1.open()
  await until(async () => (await pending(page)).length === 0, 'both settled')
  assert.deepEqual(await colCards(page, 'st-disc'), ['L1', 'L2'])
  assert.deepEqual([await colCount(page, 'st-new'), await colCount(page, 'st-disc')], ['118', '2'])
  assert.equal(state.moveCalls.length, 2)
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.2b a 5xx answer is reconciled with one read; the move is confirmed, never resent', async () => {
  let moved = false
  const { context, page, state } = await openApp({
    permissions: EDITOR,
    onView: async (boardId) => (boardId === ACTIVE && moved ? { status: 200, body: AFTER } : null),
    onMove: async () => { moved = true; return { status: 502, body: { detail: 'Bad gateway.', code: 'error' } } },
    onLead: async () => ({ status: 200, body: leadDetail('L1', 1042, DISC, 4) }),
  })
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  await keyboardMove(page, 'L1', 1)
  await until(async () => /Moved to Discovery \(confirmed after a connection problem\)/.test(await toastText(page)), 'confirmed by the read')
  assert.deepEqual([state.moveCalls.length, state.leadCalls.length], [1, 1])
  await until(async () => (await pending(page)).length === 0 && (await colCount(page, 'st-new')) === '118', 'settled')
  await context.close()
})

test('D2.2b a 5xx answer whose read fails too: unresolved, locked, no second request of either kind', async () => {
  const { context, page, state } = await openApp({
    permissions: EDITOR,
    onMove: async () => ({ status: 503, body: { detail: 'Busy.', code: 'error' } }),
    onLead: async () => ({ status: 503, body: { detail: 'Busy.', code: 'error' } }),
  })
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  await keyboardMove(page, 'L1', 1)
  await until(async () => UNRESOLVED_RE.test((await toastText(page)).trim()), 'unresolved')
  assert.deepEqual([state.moveCalls.length, state.leadCalls.length], [1, 1], 'a failed read is not repeated at once')
  assert.deepEqual(await pending(page), ['L1'])
  assert.deepEqual(await colCards(page, 'st-new'), ['L1', 'L2'])
  await keyboardMove(page, 'L1', 2)
  assert.equal(state.moveCalls.length, 1)
  await context.close()
})

test('D2.2b offline when the card is dropped: fails at once into reconciliation, stays locked, nothing is sent on reconnect', async () => {
  const { context, page, state, errors } = await openApp({ permissions: EDITOR, onMove: async () => MOVED, onLead: async () => ({ status: 200, body: leadDetail('L1', 1042, DISC, 4) }) })
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  await context.setOffline(true) // navigator.onLine false + the offline event (what pauses a default TanStack mutation)
  state.offline = true
  await keyboardMove(page, 'L1', 1)
  await until(async () => UNRESOLVED_RE.test((await toastText(page)).trim()), 'not paused: an immediate, honest message')
  assert.equal(state.moveCalls.length, 0, 'the POST never reached the server')
  assert.deepEqual(state.failedOffline.filter((r) => r.includes('/leads/')), [`POST /api/v1/companies/${CID}/leads/L1/move/`, `GET /api/v1/companies/${CID}/leads/L1/`], 'tried at once (not paused), then one read, both failing')
  assert.deepEqual(await pending(page), ['L1'], 'locked')
  assert.doesNotMatch(await toastText(page), /wasn't (moved|applied)|^Moved/)

  state.offline = false
  await context.setOffline(false)
  await page.waitForTimeout(3000)
  assert.equal(state.moveCalls.length, 0, 'no queued POST went out on reconnect')
  assert.deepEqual(await pending(page), ['L1'], 'still locked until the follow-up read or a later overview')
  await keyboardMove(page, 'L1', 1)
  assert.equal(state.moveCalls.length, 0)
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.2b a failed refresh after a move: the board says so, and Try again brings the settled board back', async () => {
  let moved = false
  let failing = 0
  const { context, page, state } = await openApp({
    permissions: EDITOR,
    onView: async (boardId) => {
      if (boardId !== ACTIVE || !moved) return null
      if (failing < 2) { failing += 1; return { status: 503, body: { detail: 'The server is busy.', code: 'error' } } }
      return { status: 200, body: AFTER }
    },
    onMove: async () => { moved = true; return MOVED },
  })
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  await keyboardMove(page, 'L1', 1)
  await page.getByText("The board couldn't be loaded.").waitFor({ timeout: 10000 })
  assert.equal(failing, 2, 'the refresh and its one automatic retry failed')
  await page.getByRole('button', { name: 'Try again' }).click()
  await until(async () => (await colCount(page, 'st-new').catch(() => '')) === '118', 'the fresh board')
  assert.deepEqual(await colCards(page, 'st-disc'), ['L1'])
  assert.deepEqual(await pending(page), [], 'settled: movable again')
  assert.equal(state.moveCalls.length, 1)
  await context.close()
})

test('D2.2b an expired access token: the session refreshes once and the move goes through', async () => {
  let moved = false
  const { context, page, state } = await openApp({
    permissions: EDITOR, refreshAccess: 'ACCESS2',
    onView: async (boardId) => (boardId === ACTIVE && moved ? { status: 200, body: AFTER } : null),
    onMove: async (call) => {
      if (call.auth === 'Bearer ACCESS') return { status: 401, body: { detail: 'Given token not valid for any token type', code: 'token_not_valid' } }
      moved = true
      return MOVED
    },
  })
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  const refreshesBefore = state.refreshCalls
  await keyboardMove(page, 'L1', 1)
  await until(async () => /Moved to Discovery/.test(await toastText(page)), 'moved')
  assert.deepEqual(state.moveCalls.map((c) => c.auth), ['Bearer ACCESS', 'Bearer ACCESS2'], 'the session\'s one retry after a 401 (refused before the move runs)')
  assert.deepEqual(state.moveCalls.map((c) => c.body), [{ expected_version: 3, board: ACTIVE, stage: 'st-disc' }, { expected_version: 3, board: ACTIVE, stage: 'st-disc' }])
  assert.equal(state.refreshCalls - refreshesBefore, 1)
  assert.equal(state.leadCalls.length, 0)
  await until(async () => (await pending(page)).length === 0 && (await colCount(page, 'st-new')) === '118', 'settled')
  await context.close()
})

test('D2.2b Enter during a keyboard drag does not open the lead; Escape cancels; Enter opens it otherwise', async () => {
  const { context, page, state } = await openApp({ permissions: EDITOR, onMove: async () => MOVED })
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L2"]').waitFor()
  await page.locator('[data-card-id="L2"]').focus()
  await page.keyboard.press('Space')
  await page.waitForTimeout(120)
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(120)
  await page.keyboard.press('Enter')
  await page.waitForTimeout(250)
  assert.equal(new URL(page.url()).pathname, '/pipeline', 'no lead opened mid-drag (D1a-1: opening a lead navigates to it)')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(150)
  assert.equal(state.moveCalls.length, 0, 'cancelled: nothing sent')
  assert.deepEqual(await colCards(page, 'st-new'), ['L1', 'L2'])
  await page.locator('[data-card-id="L2"]').focus()
  await page.keyboard.press('Enter')
  await page.waitForURL((u) => u.pathname === '/leads/L2')
  await context.close()
})

// --- D2.2b unresolved-move lock lifecycle (released only by a read of the lead) ------------------

const OTHER_BOARD = ref(MARKET, 'on_market', 'On Market')
const unresolvedBox = (page) => page.locator('[data-testid="move-unresolved"]')
const checkAgain = (page) => unresolvedBox(page).getByRole('button', { name: /Check again/ })

/** Drop L1 on Discovery with an unanswered POST and reads that stay inconclusive: the move becomes unresolved. */
async function unresolvedApp(onLead, extra = {}) {
  const { context, page, state, errors } = await openApp({ permissions: EDITOR, onMove: async () => 'drop', onLead, ...extra })
  await page.clock.install()
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  await keyboardMove(page, 'L1', 1)
  await page.clock.fastForward(2_500) // the second read, RECHECK_DELAY_MS later
  await until(async () => UNRESOLVED_RE.test((await toastText(page)).trim()), 'unresolved', 8000)
  return { context, page, state, errors }
}

test('D2.2b an unresolved lock survives every board refresh and remount; follow-ups never duplicate and never POST', async () => {
  const { context, page, state, errors } = await unresolvedApp(async () => ({ status: 200, body: leadDetail('L1', 1042, NEW, 3) }))
  assert.equal(state.leadCalls.length, 2)
  assert.deepEqual(await pending(page), ['L1'])
  assert.equal(await unresolvedBox(page).getAttribute('data-lead-id'), 'L1')
  const views = state.viewCalls.length
  assert.ok(views >= 2, 'the board was refreshed after the mark')

  await page.clock.fastForward(31_000) // first follow-up: still at the source, original version
  await until(async () => state.leadCalls.length === 3, 'one follow-up read')
  await page.getByRole('link', { name: 'Operations', exact: true }).first().click()
  await page.waitForURL((u) => u.pathname === '/transactions')
  await page.locator('[data-column-id="op-uc"]').waitFor()
  await page.getByRole('link', { name: 'Sales', exact: true }).first().click()
  await page.waitForURL((u) => u.pathname === '/pipeline')
  await page.locator('[data-card-id="L1"][data-pending="true"]').waitFor()
  assert.equal(await unresolvedBox(page).count(), 1, 'remount: still unresolved and locked')

  await page.clock.fastForward(61_000) // second follow-up
  await until(async () => state.leadCalls.length === 4, 'the second follow-up')
  await page.waitForTimeout(300)
  assert.equal(state.leadCalls.length, 4, 'one schedule per lead: the remount added no reads')
  assert.deepEqual(await pending(page), ['L1'], 'no board refresh or remount released it')
  await keyboardMove(page, 'L1', 1)
  assert.equal(state.moveCalls.length, 1, 'never a second POST')
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.2b a refresh in which the lead is missing releases nothing; Check again finds it on another board: released as a change', async () => {
  let readAnswer = { status: 200, body: leadDetail('L1', 1042, NEW, 3) }
  const missing = { ...VIEWS[ACTIVE], columns: [{ ...VIEWS[ACTIVE].columns[0], count: 119, cards: [VIEWS[ACTIVE].columns[0].cards[1]] }, VIEWS[ACTIVE].columns[1], VIEWS[ACTIVE].columns[2]] }
  let gone = false
  const { context, page, state } = await unresolvedApp(async () => readAnswer, {
    onView: async (boardId) => (boardId === ACTIVE && gone ? { status: 200, body: missing } : null),
  })
  gone = true // from now on the Active Leads overview no longer has L1
  await page.getByRole('tab', { name: /On Market/ }).click()
  await page.locator('[data-card-id="M1"]').waitFor()
  await page.getByRole('tab', { name: /Active Leads/ }).click()
  await until(async () => (await colCount(page, 'st-new')) === '119', 'a successful overview without L1')
  assert.equal(await page.locator('[data-card-id="L1"]').count(), 0, 'not on the board')
  assert.equal(state.leadCalls.length, 2, 'the refresh is not a reconciliation: no read, no release')
  assert.equal(state.moveCalls.length, 1)

  readAnswer = { status: 404, body: { detail: 'No such lead.', code: 'lead_not_found' } }
  // The card is not shown, so Check again is not on screen; the next automatic read decides.
  await page.clock.fastForward(31_000)
  await until(async () => state.leadCalls.length === 3, 'the follow-up read')
  await page.getByRole('tab', { name: /On Market/ }).click()
  await page.getByRole('tab', { name: /Active Leads/ }).click()
  await until(async () => state.viewCalls.filter((c) => c.boardId === ACTIVE).length >= 3, 'another overview')

  readAnswer = { status: 200, body: { ...leadDetail('L1', 1042, ref('mk-1', 'listed', 'Listed'), 5), board: OTHER_BOARD } }
  gone = false // (the overview would show it again if it came back; it must not matter)
  await page.clock.fastForward(61_000)
  await until(async () => state.leadCalls.length === 4, 'the second follow-up read')
  await until(async () => /This lead changed while the move was being processed\./.test(await toastText(page)), 'released as a change')
  assert.equal(state.moveCalls.length, 1, 'never a second POST')
  await context.close()
})

test('D2.2b Check again: an inconclusive read keeps the lock; a read at the target with expected + 1 confirms and releases', async () => {
  let answer = { status: 503, body: { detail: 'Busy.', code: 'error' } }
  let moved = false
  const { context, page, state } = await unresolvedApp(async () => answer, {
    onView: async (boardId) => (boardId === ACTIVE && moved ? { status: 200, body: AFTER } : null),
  })
  assert.equal(state.leadCalls.length, 1, 'a failed read is not repeated at once')
  await checkAgain(page).click()
  await until(async () => state.leadCalls.length === 2, 'Check again reads the lead')
  await until(async () => UNRESOLVED_RE.test((await toastText(page)).trim()), 'still unknown, said so')
  assert.deepEqual(await pending(page), ['L1'], 'a failed read keeps the lock')

  answer = { status: 200, body: leadDetail('L1', 1042, NEW, 3) }
  await checkAgain(page).click()
  await until(async () => state.leadCalls.length === 3, 'read again')
  await page.waitForTimeout(200)
  assert.deepEqual(await pending(page), ['L1'], 'source, original version: still locked')

  answer = { status: 200, body: leadDetail('L1', 1042, DISC, 4) }
  moved = true
  await checkAgain(page).click()
  await until(async () => /Moved to Discovery \(confirmed after a connection problem\)/.test(await toastText(page)), 'confirmed')
  await until(async () => (await pending(page)).length === 0 && (await colCount(page, 'st-new')) === '118', 'released, the fresh board settled')
  assert.deepEqual(await colCards(page, 'st-disc'), ['L1'])
  assert.equal(await unresolvedBox(page).count(), 0)
  assert.equal(state.moveCalls.length, 1, 'only GETs: never a second POST')
  const reads = state.leadCalls.length
  await page.clock.fastForward(300_000)
  await page.waitForTimeout(300)
  assert.equal(state.leadCalls.length, reads, 'the schedule stopped')
  await context.close()
})

test('D2.2b two unresolved leads are followed up independently', async () => {
  const answers = { L1: { status: 200, body: leadDetail('L1', 1042, NEW, 3) }, L2: { status: 200, body: leadDetail('L2', 1041, NEW, 3) } }
  const { context, page, state } = await openApp({ permissions: EDITOR, onMove: async () => 'drop', onLead: async (call) => answers[call.leadId] })
  await page.clock.install()
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  await keyboardMove(page, 'L1', 1)
  await keyboardMove(page, 'L2', 1)
  await page.clock.fastForward(2_500)
  await until(async () => (await unresolvedBox(page).count()) === 2, 'both unresolved', 8000)
  answers.L2 = { status: 200, body: leadDetail('L2', 1041, DISC, 6) } // L2 changed elsewhere; L1 stays unknown
  await page.clock.fastForward(31_000)
  await until(async () => state.leadCalls.filter((c) => c.leadId === 'L2').length === 3, 'L2 followed up')
  await until(async () => (await pending(page)).join() === 'L1', 'L2 released, L1 still locked')
  assert.equal(state.leadCalls.filter((c) => c.leadId === 'L1').length, 3, 'one follow-up each')
  assert.equal(state.moveCalls.length, 2)
  await context.close()
})

// --- D2.2c: the Cancelled gated move (Operations board "Canceled & Stuck") ----------------------

const OPS_CANC = '0b000000-0000-4000-8000-000000000009'
const RS = ref('op-rs', 'resolved_soon', 'Resolved Soon')
const CANC = ref('op-canc', 'cancelled', 'Cancelled')
const CANC_BOARD = ref(OPS_CANC, 'canceled_and_stuck', 'Canceled & Stuck')
const CANC_BOARDS = [boardItem(OPS_CANC, 'canceled_and_stuck', 'Canceled & Stuck', 'operations', 0, [stageItem('op-rs', 'resolved_soon', 'Resolved Soon', 0), stageItem('op-canc', 'cancelled', 'Cancelled', 2)]), ...BOARDS]
const GATE_HINT = { key: 'cancelled', supported: true }
const opsCard = (id, number, stage, version = 3) => card(id, number, { board: CANC_BOARD, stage, version })
const cancView = ({ moved = false } = {}) => ({
  board: { id: OPS_CANC, key: 'canceled_and_stuck', name: 'Canceled & Stuck', kind: 'operations', position: 0 }, page_size: 50, sort, header_total: 3,
  tabs: [{ id: OPS_CANC, key: 'canceled_and_stuck', name: 'Canceled & Stuck', kind: 'operations', position: 0, count: 3 }],
  columns: [
    { id: 'op-rs', key: 'resolved_soon', name: 'Resolved Soon', color: '#64748b', position: 0, count: moved ? 1 : 2, next_cursor: null, move_gate: null, entry_gate: null,
      cards: moved ? [opsCard('C2', 802, RS)] : [opsCard('C1', 801, RS), opsCard('C2', 802, RS)] },
    { id: 'op-stuck', key: 'stuck', name: 'Stuck', color: '#f59e0b', position: 1, count: 0, next_cursor: null, move_gate: null, entry_gate: null, cards: [] },
    { id: 'op-canc', key: 'cancelled', name: 'Cancelled', color: '#ef4444', position: 4, count: moved ? 2 : 1, next_cursor: null, move_gate: GATE_HINT, entry_gate: null,
      cards: moved ? [opsCard('C1', 801, CANC, 4), opsCard('C9', 809, CANC)] : [opsCard('C9', 809, CANC)] },
  ],
  handoff: null, financials: { supported: false },
})
const uid = (n) => `aaaaaaaa-aaaa-4aaa-8aaa-${String(n).padStart(12, '0')}`
const fopt = (n, key, label, over = {}) => ({ id: uid(n), key, label, parent_id: null, requires_note: false, requires_reason: false, ...over })
const SELLER = fopt(1, 'seller_issues', 'Seller Issues', { requires_reason: true })
const TITLE = fopt(2, 'title_issues', 'Title Issues')
const R_PRICE = fopt(11, 'price', 'Price too low', { parent_id: SELLER.id })
const R_MIND = fopt(12, 'changed_mind', 'Changed mind', { parent_id: SELLER.id })
const R_OTHER = fopt(13, 'other', 'Other', { parent_id: SELLER.id, requires_note: true })
const formsWith = (reasons = [R_PRICE, R_MIND, R_OTHER]) => ({
  gates: [
    { key: 'cold', supported: true, refusal_code: null, form: null },
    { key: 'dead', supported: true, refusal_code: null, form: null },
    { key: 'cancelled', supported: true, refusal_code: null, form: { fields: [
      { name: 'category', type: 'choice', required: 'yes', required_when: null, otherwise_required: null, depends_on: null, options: [SELLER, TITLE] },
      { name: 'reason', type: 'choice', required: 'conditional', required_when: { field: 'category', option_flag: 'requires_reason' }, otherwise_required: 'no', depends_on: 'category', options: reasons },
      { name: 'note', type: 'text', required: 'conditional', required_when: { field: 'reason', option_flag: 'requires_note' }, otherwise_required: 'no', depends_on: null, options: null },
    ] } },
  ],
})
const cancLead = (version = 4, stage = CANC) => ({ ...leadDetail('C1', 801, stage, version), board: CANC_BOARD })
const CANCELLED = { status: 200, body: cancLead() }
const UUID4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const dialog = (page) => page.getByTestId('gated-move-dialog')
const optionLabels = (page, name) => dialog(page).locator(`[data-field="${name}"] option`).evaluateAll((els) => els.map((e) => e.textContent))
const choose = (page, name, label) => dialog(page).locator(`[data-field="${name}"] select`).selectOption({ label })
const fieldShown = (page, name) => dialog(page).locator(`[data-field="${name}"]`).count()
const fieldError = (page, name) => dialog(page).locator(`[data-field="${name}"] [role="alert"]`).innerText()
const submitDialog = (page) => dialog(page).getByRole('button', { name: 'Move lead' }).click()

/** The Canceled & Stuck board, whose overview shows C1 in Cancelled once a move was answered 200. */
async function cancApp(onMove, extra = {}) {
  const box = { moved: false }
  const app = await openApp({
    permissions: EDITOR, boards: CANC_BOARDS, views: { ...VIEWS, [OPS_CANC]: cancView() }, moveForms: formsWith(),
    onView: async (boardId) => (boardId === OPS_CANC && box.moved ? { status: 200, body: cancView({ moved: true }) } : null),
    onMove: async (call, n) => {
      const answer = await onMove(call, n)
      if (answer && answer !== 'drop' && answer.status === 200) box.moved = true
      return answer
    },
    ...extra,
  })
  await signInTo(app.page, '/transactions')
  await app.page.locator('[data-card-id="C1"]').waitFor()
  return { ...app, box }
}

test('D2.2c a drop on Cancelled opens "Move to Cancelled" with the server form; nothing moves or is sent until submit', async () => {
  const g = gate()
  const { context, page, state, errors } = await cancApp(async () => { await g.promise; return CANCELLED })
  const demoBefore = await crmStore(page)
  await pointerMove(page, 'C1', 'op-canc')
  await dialog(page).waitFor()
  assert.equal(await dialog(page).getByRole('heading').innerText(), 'Move to Cancelled')
  assert.match(await dialog(page).innerText(), /Lead #801 to Cancelled\./)
  assert.equal(state.moveCalls.length, 0, 'no POST while the dialog is open')
  assert.deepEqual(await pending(page), [], 'no optimistic move while the dialog is merely open')
  assert.deepEqual(await colCards(page, 'op-rs'), ['C1', 'C2'])
  assert.deepEqual([await colCount(page, 'op-rs'), await colCount(page, 'op-canc')], ['2', '1'])
  await until(async () => (await optionLabels(page, 'category')).length === 3, 'the categories from the server')
  assert.deepEqual(await optionLabels(page, 'category'), ['Choose…', 'Seller Issues', 'Title Issues'])
  assert.equal(await fieldShown(page, 'reason'), 0, 'no reason before a category')
  assert.equal(state.formCalls, 1)

  await choose(page, 'category', 'Seller Issues')
  assert.deepEqual(await optionLabels(page, 'reason'), ['Choose…', 'Price too low', 'Changed mind', 'Other'], 'reasons of that category only')
  await choose(page, 'category', 'Title Issues')
  assert.equal(await fieldShown(page, 'reason'), 0, 'Title Issues has no reasons')
  await dialog(page).locator('[data-field="note"] textarea').fill('  Lien found  ')
  await submitDialog(page)

  await page.locator('[data-column-id="op-canc"] [data-card-id="C1"][data-pending="true"]').waitFor()
  assert.equal(state.moveCalls.length, 1)
  const { body } = state.moveCalls[0]
  assert.deepEqual(Object.keys(body), ['expected_version', 'board', 'stage', 'form', 'request_id'])
  assert.deepEqual({ ...body, request_id: 'x' }, { expected_version: 3, board: OPS_CANC, stage: 'op-canc', form: { gate: 'cancelled', category: TITLE.id, reason: null, note: 'Lien found' }, request_id: 'x' })
  assert.match(body.request_id, UUID4)

  g.open()
  await until(async () => (await dialog(page).count()) === 0, 'the dialog closes')
  await until(async () => (await colCount(page, 'op-canc')) === '2', 'the server counts after the refetch')
  assert.deepEqual(await colCards(page, 'op-rs'), ['C2'])
  assert.deepEqual(await colCards(page, 'op-canc'), ['C1', 'C9'])
  assert.deepEqual(await pending(page), [])
  await until(async () => /Moved to Cancelled/.test(await toastText(page)), 'the success message')
  assert.equal(state.moveCalls.length, 1)
  assert.equal(await crmStore(page), demoBefore, 'API mode never writes the demo CRM store')
  assert.deepEqual(state.unexpected, [])
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.2c a keyboard drop opens the dialog too; Cancel closes it with no change; reopening starts empty', async () => {
  const { context, page, state, errors } = await cancApp(async () => CANCELLED)
  await keyboardMove(page, 'C1', 2)
  await dialog(page).waitFor()
  assert.equal(state.moveCalls.length, 0)
  await until(async () => (await optionLabels(page, 'category')).length === 3, 'loaded')
  await choose(page, 'category', 'Seller Issues')
  await choose(page, 'reason', 'Other')
  await dialog(page).locator('[data-field="note"] textarea').fill('draft')
  await dialog(page).getByRole('button', { name: 'Cancel' }).click()
  await until(async () => (await dialog(page).count()) === 0, 'closed')
  assert.deepEqual(await colCards(page, 'op-rs'), ['C1', 'C2'], 'nothing moved')
  assert.deepEqual(await pending(page), [])
  assert.equal(state.moveCalls.length, 0, 'nothing sent')
  assert.deepEqual(await draggables(page), ['C1', 'C2', 'C9'], 'still draggable')

  await keyboardMove(page, 'C1', 2)
  await dialog(page).waitFor()
  await until(async () => state.formCalls === 2, 'the definitions are read again on open')
  assert.equal(await dialog(page).locator('[data-field="category"] select').inputValue(), '', 'a fresh form')
  assert.equal(await dialog(page).locator('[data-field="note"] textarea').inputValue(), '')
  await page.keyboard.press('Escape')
  await until(async () => (await dialog(page).count()) === 0, 'Escape closes it')
  assert.equal(state.moveCalls.length, 0)
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.2c required fields are checked before sending; a category change clears reason and note', async () => {
  const { context, page, state } = await cancApp(async () => CANCELLED)
  await pointerMove(page, 'C1', 'op-canc')
  await until(async () => (await optionLabels(page, 'category')).length === 3, 'loaded')
  assert.equal(await dialog(page).getByRole('button', { name: 'Move lead' }).isEnabled(), true, 'the button stays enabled while incomplete')
  await submitDialog(page)
  assert.equal(await fieldError(page, 'category'), 'Choose a category.')
  await choose(page, 'category', 'Seller Issues')
  assert.match(await dialog(page).locator('[data-field="reason"] label').textContent(), /\(required\)/)
  await submitDialog(page)
  assert.equal(await fieldError(page, 'reason'), 'Choose a reason.')
  await choose(page, 'reason', 'Other')
  assert.match(await dialog(page).locator('[data-field="note"] label').textContent(), /\(required\)/, 'Other requires a note')
  await dialog(page).locator('[data-field="note"] textarea').fill('   ')
  await submitDialog(page)
  assert.equal(await fieldError(page, 'note'), 'Enter a note.')
  assert.equal(state.moveCalls.length, 0, 'nothing sent while required fields are empty')

  await dialog(page).locator('[data-field="note"] textarea').fill('Seller moved abroad')
  await choose(page, 'category', 'Title Issues')
  assert.equal(await fieldShown(page, 'reason'), 0)
  assert.equal(await dialog(page).locator('[data-field="note"] textarea').inputValue(), '', 'the note was cleared with the category')
  await choose(page, 'category', 'Seller Issues')
  assert.equal(await dialog(page).locator('[data-field="reason"] select').inputValue(), '', 'the reason was cleared')

  await choose(page, 'reason', 'Other')
  await dialog(page).locator('[data-field="note"] textarea').fill('Seller moved abroad')
  await submitDialog(page)
  await until(async () => state.moveCalls.length === 1, 'sent')
  assert.deepEqual(state.moveCalls[0].body.form, { gate: 'cancelled', category: SELLER.id, reason: R_OTHER.id, note: 'Seller moved abroad' })
  await until(async () => (await dialog(page).count()) === 0, 'closed after success')
  await context.close()
})

test('D2.2c a refused form keeps the dialog open with inline errors; a disabled option reloads the definitions; the next submit has a new request id', async () => {
  let forms = formsWith()
  const { context, page, state } = await cancApp(async (call, n) => (n === 1
    ? { status: 400, body: { detail: 'The move form is not valid.', code: 'move_form_invalid', fields: { reason: [{ code: 'option_disabled' }] } } }
    : CANCELLED), { onForms: async () => ({ status: 200, body: forms }) })
  await pointerMove(page, 'C1', 'op-canc')
  await until(async () => (await optionLabels(page, 'category')).length === 3, 'loaded')
  await choose(page, 'category', 'Seller Issues')
  await choose(page, 'reason', 'Changed mind')
  forms = formsWith([R_PRICE, R_OTHER]) // an admin disabled "Changed mind" meanwhile
  await submitDialog(page)

  await until(async () => (await dialog(page).locator('[data-field="reason"] [role="alert"]').count()) === 1, 'the inline field error')
  assert.equal(await fieldError(page, 'reason'), 'That reason is no longer available. Choose another.')
  assert.equal(await dialog(page).count(), 1, 'the dialog stays open')
  assert.deepEqual(await colCards(page, 'op-rs'), ['C1', 'C2'], 'rolled back')
  assert.deepEqual(await pending(page), [])
  await until(async () => state.formCalls === 2, 'the definitions were read again')
  await until(async () => !(await optionLabels(page, 'reason')).includes('Changed mind'), 'the disabled reason is gone')
  assert.equal(await dialog(page).locator('[data-field="reason"] select').inputValue(), '', 'the refused choice was cleared')
  assert.equal(await page.locator('div.fixed[aria-live="polite"]').count() ? (await toastText(page)).includes('not valid') : false, false, 'no toast: the dialog explains it')

  await choose(page, 'reason', 'Price too low')
  await submitDialog(page)
  await until(async () => state.moveCalls.length === 2, 'the corrected submit')
  const [first, second] = state.moveCalls.map((c) => c.body)
  assert.match(second.request_id, UUID4)
  assert.notEqual(second.request_id, first.request_id, 'a fresh id after a definite refusal')
  assert.equal(second.expected_version, 3, 'the version captured at the drop')
  await until(async () => (await dialog(page).count()) === 0, 'closed after success')
  await until(async () => (await colCards(page, 'op-canc')).join() === 'C1,C9', 'moved')
  await context.close()
})

test('D2.2c 403, 404 and version conflict close the dialog, roll back, and report as for plain moves', async () => {
  const cases = [
    [{ status: 403, body: { detail: 'You do not have permission to perform this action.' } }, /You don't have permission to move leads\./, 1],
    [{ status: 404, body: { detail: 'Gone.', code: 'lead_not_found' } }, /no longer available\. The board was refreshed\./, 2],
    [{ status: 409, body: { detail: 'The lead was changed by someone else. Reload it and try again.', code: 'version_conflict', current_version: 5 } }, /Someone else changed this lead\. The board was refreshed — try the move again\./, 2],
  ]
  for (const [answer, message, views] of cases) {
    const { context, page, state } = await cancApp(async () => answer)
    const label = String(answer.body.code ?? answer.status)
    await pointerMove(page, 'C1', 'op-canc')
    await until(async () => (await optionLabels(page, 'category')).length === 3, `${label}: loaded`)
    await choose(page, 'category', 'Title Issues')
    await submitDialog(page)
    await until(async () => (await dialog(page).count()) === 0, `${label}: closed`)
    await until(async () => message.test(await toastText(page)), `${label}: message`)
    assert.deepEqual(await colCards(page, 'op-rs'), ['C1', 'C2'], `${label}: rolled back`)
    await until(async () => state.viewCalls.length === views, `${label}: ${views} view read(s)`)
    assert.equal(state.moveCalls.length, 1, `${label}: nothing resent`)
    if (answer.status === 403) await until(async () => (await draggables(page)).length === 0, '403: dragging withdrawn')
    await context.close()
  }
})

test('D2.2c an ambiguous submit: no second POST; reads settle it; the attempt keeps its request id', async () => {
  let lead = cancLead(3, RS)
  const { context, page, state, errors } = await openApp({
    permissions: EDITOR, boards: CANC_BOARDS, views: { ...VIEWS, [OPS_CANC]: cancView() }, moveForms: formsWith(),
    onMove: async () => 'drop', onLead: async () => ({ status: 200, body: lead }),
  })
  await page.clock.install()
  await signInTo(page, '/transactions')
  await page.locator('[data-card-id="C1"]').waitFor()
  await pointerMove(page, 'C1', 'op-canc')
  await until(async () => (await optionLabels(page, 'category')).length === 3, 'loaded')
  await choose(page, 'category', 'Title Issues')
  await submitDialog(page)
  await page.clock.fastForward(2_500)
  await until(async () => UNRESOLVED_RE.test((await toastText(page)).trim()), 'unresolved', 8000)
  assert.equal(await dialog(page).count(), 0, 'the dialog closed: the board shows the unresolved move')
  assert.deepEqual(await pending(page), ['C1'], 'locked')
  assert.equal(state.moveCalls.length, 1)

  lead = cancLead(4, CANC) // the POST had been applied
  await page.clock.fastForward(31_000)
  await until(async () => /Moved to Cancelled/.test(await toastText(page)), 'established by a read', 8000)
  assert.equal(state.moveCalls.length, 1, 'never a second POST')
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.2c a replayed answer (200 with Idempotent-Replay) is a success like any other', async () => {
  const { context, page, state } = await cancApp(async () => ({ ...CANCELLED, headers: { 'Idempotent-Replay': 'true' } }))
  await pointerMove(page, 'C1', 'op-canc')
  await until(async () => (await optionLabels(page, 'category')).length === 3, 'loaded')
  await choose(page, 'category', 'Title Issues')
  await submitDialog(page)
  await until(async () => (await dialog(page).count()) === 0, 'closed')
  await until(async () => /Moved to Cancelled/.test(await toastText(page)), 'success')
  await until(async () => (await colCards(page, 'op-canc')).join() === 'C1,C9', 'the server board')
  assert.equal(state.moveCalls.length, 1)
  await context.close()
})

test('D2.2c a plain drop the server answers with move_form_required for Cancelled opens the dialog instead of a message', async () => {
  // An overview without the hint (an older snapshot): the drop is sent plain; the server asks for the form.
  const noHint = cancView()
  noHint.columns = noHint.columns.map((c) => ({ ...c, move_gate: null }))
  const { context, page, state } = await cancApp(async (call, n) => (n === 1
    ? { status: 409, body: { detail: 'This move needs its form.', code: 'move_form_required', gate: { key: 'cancelled', supported: true, requires: ['category'] } } }
    : CANCELLED), { views: { ...VIEWS, [OPS_CANC]: noHint } })
  await pointerMove(page, 'C1', 'op-canc')
  await dialog(page).waitFor()
  assert.deepEqual(state.moveCalls[0].body, { expected_version: 3, board: OPS_CANC, stage: 'op-canc' })
  assert.deepEqual(await colCards(page, 'op-rs'), ['C1', 'C2'], 'rolled back while the form is asked for')
  await until(async () => (await optionLabels(page, 'category')).length === 3, 'loaded')
  await choose(page, 'category', 'Title Issues')
  await submitDialog(page)
  await until(async () => state.moveCalls.length === 2, 'sent with the form')
  assert.deepEqual(state.moveCalls[1].body.form, { gate: 'cancelled', category: TITLE.id, reason: null })
  await until(async () => (await dialog(page).count()) === 0, 'closed')
  await context.close()
})

test('D2.2c a column whose gate is unsupported or has no dialog here moves as before (the server decides)', async () => {
  const unsupported = cancView()
  unsupported.columns = unsupported.columns.map((c) => (c.id === 'op-canc' ? { ...c, move_gate: { key: 'cancelled', supported: false } } : c))
  const { context, page, state } = await cancApp(async () => ({ status: 409, body: { detail: 'This move is not supported yet, so the lead was not moved.', code: 'move_gate_unsupported', gate: { key: 'cancelled', requires: [] } } }),
    { views: { ...VIEWS, [OPS_CANC]: unsupported } })
  await pointerMove(page, 'C1', 'op-canc')
  await until(async () => state.moveCalls.length === 1, 'a plain POST')
  assert.equal(await dialog(page).count(), 0, 'no dialog')
  assert.equal(state.formCalls, 0, 'no form read')
  await until(async () => /not supported yet/.test(await toastText(page)), 'the server message')
  assert.deepEqual(await colCards(page, 'op-rs'), ['C1', 'C2'])
  await context.close()
})

// --- D2.2c review hardening (L1, L2, L4) ----------------------------------------------------------

const noCategories = () => {
  const f = formsWith([])
  f.gates[2].form.fields[0].options = []
  return f
}
const blockedBox = (page) => dialog(page).getByTestId('gated-move-blocked')

test('D2.2c L1 no categories available: a visible, accessible explanation; nothing is sent', async () => {
  const { context, page, state, errors } = await cancApp(async () => CANCELLED, { moveForms: noCategories() })
  await pointerMove(page, 'C1', 'op-canc')
  await blockedBox(page).waitFor()
  assert.equal(await blockedBox(page).getAttribute('role'), 'alert')
  assert.equal(await blockedBox(page).innerText(), "No category choices are available right now, so this move can't be completed.")
  assert.equal(await fieldShown(page, 'category'), 0, 'no empty choice is drawn')
  const button = dialog(page).getByRole('button', { name: 'Move lead' })
  assert.equal(await button.getAttribute('aria-describedby'), await blockedBox(page).getAttribute('id'), 'the button points at the explanation')
  await submitDialog(page)
  await page.waitForTimeout(200)
  assert.equal(state.moveCalls.length, 0, 'nothing sent')
  assert.equal(await blockedBox(page).isVisible(), true, 'still explained after pressing the button')
  assert.deepEqual(await pending(page), [])
  await dialog(page).getByRole('button', { name: 'Cancel' }).click()
  await until(async () => (await dialog(page).count()) === 0, 'closes cleanly')
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.2c L1 a category without reasons: fine when no reason is required; explained when the backend requires one', async () => {
  // Seller Issues says requires_reason, but no reason is listed for it; Title Issues requires none.
  const { context, page, state } = await cancApp(async () => CANCELLED, { moveForms: formsWith([]) })
  await pointerMove(page, 'C1', 'op-canc')
  await until(async () => (await optionLabels(page, 'category')).length === 3, 'loaded')
  await choose(page, 'category', 'Title Issues')
  assert.equal(await blockedBox(page).count(), 0, 'Title Issues needs no reason: not blocked')
  await choose(page, 'category', 'Seller Issues')
  await blockedBox(page).waitFor()
  assert.equal(await blockedBox(page).innerText(), "No reason choices are available right now, so this move can't be completed.")
  await submitDialog(page)
  await page.waitForTimeout(200)
  assert.equal(state.moveCalls.length, 0, 'nothing sent while blocked')
  await choose(page, 'category', 'Title Issues')
  assert.equal(await blockedBox(page).count(), 0)
  await submitDialog(page)
  await until(async () => state.moveCalls.length === 1, 'sent once unblocked')
  assert.deepEqual(state.moveCalls[0].body.form, { gate: 'cancelled', category: TITLE.id, reason: null })
  await until(async () => (await dialog(page).count()) === 0, 'closed')
  await context.close()
})

test('D2.2c L4 unknown_field closes the dialog with a message and rolls back; reopening uses a fresh request id', async () => {
  const { context, page, state } = await cancApp(async (call, n) => (n === 1
    ? { status: 400, body: { detail: 'Unknown form field(s): extra.', code: 'unknown_field' } }
    : CANCELLED))
  await pointerMove(page, 'C1', 'op-canc')
  await until(async () => (await optionLabels(page, 'category')).length === 3, 'loaded')
  await choose(page, 'category', 'Title Issues')
  await submitDialog(page)
  await until(async () => (await dialog(page).count()) === 0, 'the dialog closes: resubmitting would repeat the refusal')
  await until(async () => /doesn't match what the server expects/.test(await toastText(page)), 'a neutral message')
  assert.deepEqual(await colCards(page, 'op-rs'), ['C1', 'C2'], 'rolled back')
  assert.deepEqual(await pending(page), [])
  await page.waitForTimeout(300)
  assert.equal(state.moveCalls.length, 1, 'no automatic retry')

  await pointerMove(page, 'C1', 'op-canc')
  await until(async () => (await optionLabels(page, 'category')).length === 3, 'reopened')
  await choose(page, 'category', 'Title Issues')
  await submitDialog(page)
  await until(async () => state.moveCalls.length === 2, 'sent from the new dialog')
  assert.notEqual(state.moveCalls[1].body.request_id, state.moveCalls[0].body.request_id, 'a fresh request id')
  await until(async () => (await dialog(page).count()) === 0, 'closed after success')
  await context.close()
})

test('D2.2c L2 a fallback for another lead never replaces the open dialog; it is reported instead', async () => {
  const g = gate()
  const noStuckHint = cancView() // Stuck has no hint, Cancelled has one
  const { context, page, state, errors } = await cancApp(async (call) => {
    if (call.leadId === 'C2') {
      await g.promise
      return { status: 409, body: { detail: 'This move needs its form.', code: 'move_form_required', gate: { key: 'cancelled', supported: true, requires: ['category'] } } }
    }
    return CANCELLED
  }, { views: { ...VIEWS, [OPS_CANC]: noStuckHint } })
  await keyboardMove(page, 'C2', 1) // a plain move to Stuck, held
  await until(async () => state.moveCalls.length === 1, 'C2 sent')
  await pointerMove(page, 'C1', 'op-canc')
  await until(async () => (await optionLabels(page, 'category')).length === 3, 'C1 dialog open')
  await choose(page, 'category', 'Title Issues')

  g.open() // C2's answer asks for a form while C1's dialog is open
  await until(async () => /Lead #802 needs a form to move to Stuck, so it was not moved\. Finish the open form, then move it again\./.test(await toastText(page)), 'the fallback is reported')
  assert.match(await dialog(page).innerText(), /Lead #801 to Cancelled\./, 'still the dialog for C1')
  assert.equal(await dialog(page).locator('[data-field="category"] select').inputValue(), TITLE.id, 'its values kept')
  await until(async () => (await colCards(page, 'op-stuck')).length === 0, 'C2 rolled back')

  await submitDialog(page)
  await until(async () => state.moveCalls.length === 2, 'C1 sent')
  assert.equal(state.moveCalls[1].leadId, 'C1')
  assert.deepEqual(state.moveCalls[1].body.form, { gate: 'cancelled', category: TITLE.id, reason: null })
  await until(async () => (await dialog(page).count()) === 0, 'closed after success')
  assert.equal(state.moveCalls.length, 2, 'C2 never resent')
  assert.deepEqual(errors, [])
  await context.close()
})

// --- D1a-1: API-backed Lead Detail ---------------------------------------------------------------

/** A full lead detail exactly as LeadDetailSerializer shapes it (contacts, properties, money, seats, tags). */
const richLead = (over = {}) => ({
  ...leadDetail('L1', 1042, DISC, 4),
  temperature: 'hot', channel: ref('ch', 'direct_mail', 'Direct Mail'), vendor: ref('v1', '', 'Acme Mailers'), source: ref('src', 'manual', 'Manual'),
  asking_price: '185000.10', last_offer: null, arv: '250000.00', cash_mao: null, rehab_estimate: '30000.00', novation_mao: null, list_price: null,
  contacts: [
    { id: 'lc2', role: 'seller', side: '', label: 'Spouse', is_primary: false, position: 1,
      contact: { id: 'p2', version: 1, kind: 'person', first_name: 'John', last_name: 'Doe', company_name: '', notes: '', points: [] } },
    { id: 'lc1', role: 'seller', side: '', label: '', is_primary: true, position: 0,
      contact: { id: 'p1', version: 2, kind: 'person', first_name: 'Jane', last_name: 'Doe', company_name: '', notes: 'Prefers texts.', points: [
        { id: 'e1', kind: 'email', value: 'jane@example.com', label: '', is_primary: true, do_not_disturb: false },
        { id: 'ph1', kind: 'phone', value: '(555) 010-0000', label: 'Mobile', is_primary: true, do_not_disturb: true },
      ] } },
  ],
  properties: [
    { id: 'lp1', is_primary: true, property: { id: 'pr1', street_address: '1042 Oak St', city: 'Austin', state: 'TX', postal_code: '78701', bedrooms: 3 } },
    { id: 'lp2', is_primary: false, property: { id: 'pr2', street_address: '', city: '', state: '', postal_code: '' } },
  ],
  seats: [{ role: 'sales_rep', membership_id: 'm-secret-1', assigned_at: '2026-12-20T10:00:00Z' }],
  tags: [{ id: 't1', name: 'Motivated', color: '' }],
  created_by_id: 'u-secret-2',
  ...over,
})
const leadPage = (page) => page.getByTestId('lead-detail')

test('D1a-1 a board card opens its lead from the server: only LeadDetail fields shown; Back returns to the same board', async () => {
  const { context, page, state, errors } = await openApp({ onLead: async () => ({ status: 200, body: richLead() }) })
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  const demoBefore = await crmStore(page)
  await page.locator('[data-card-id="L1"]').click()
  await page.waitForURL((u) => u.pathname === '/leads/L1')
  await leadPage(page).waitFor()
  assert.deepEqual(state.leadCalls, [{ leadId: 'L1' }])
  assert.ok(state.calls.includes(`GET /api/v1/companies/${CID}/leads/L1/`), 'the signed-in company and the route id')

  const text = await leadPage(page).innerText()
  assert.equal(await page.getByRole('heading', { level: 1 }).innerText(), '1042 Oak St, Austin, TX 78701')
  assert.match(text, /Lead #1042 · Active Leads · Discovery · in stage since Dec 30, 2026/)
  assert.match(text, /Hot/)
  assert.match(text, /Motivated/)
  // Contacts: server position order; phone before email; flags.
  const contacts = await page.locator('[data-contact-id]').evaluateAll((els) => els.map((e) => e.dataset.contactId))
  assert.deepEqual(contacts, ['p1', 'p2'])
  const jane = await page.locator('[data-contact-id="p1"]').innerText()
  assert.match(jane, /Jane Doe[\s\S]*Seller · Primary[\s\S]*\(555\) 010-0000 · Mobile · Primary · Do not disturb[\s\S]*jane@example\.com · Primary[\s\S]*Prefers texts\./)
  assert.match(await page.locator('[data-contact-id="p2"]').innerText(), /John Doe[\s\S]*Seller · Spouse/)
  assert.equal(await page.locator('[data-contact-id="p1"] a[href="tel:(555) 010-0000"]').count(), 1)
  // Properties: address fields only; one without an address says so.
  assert.match(await page.locator('[data-property-id="pr1"]').innerText(), /1042 Oak St, Austin, TX 78701 · Primary/)
  assert.match(await page.locator('[data-property-id="pr2"]').innerText(), /No address yet/)
  assert.doesNotMatch(text, /bedrooms|\b3 bed/i, 'untyped property fields are not drawn')
  // Money: decimal strings exactly, "—" for null.
  const money = Object.fromEntries(await page.locator('[data-money]').evaluateAll((els) => els.map((e) => [e.dataset.money, e.textContent])))
  assert.deepEqual(money, { asking_price: '$185,000.10', last_offer: '—', arv: '$250,000', cash_mao: '—', rehab_estimate: '$30,000', novation_mao: '—', list_price: '—' })
  assert.match(text, /Source\s+Manual[\s\S]*Channel\s+Direct Mail[\s\S]*Vendor\s+Acme Mailers[\s\S]*Created\s+Dec 1, 2026[\s\S]*Updated\s+Dec 30, 2026/)
  assert.match(await page.getByTestId('lead-seats').innerText(), /^Sales rep · assigned Dec 20, 2026$/)
  assert.doesNotMatch(text, /m-secret-1|u-secret-2/, 'no raw membership or user ids')
  for (const name of ['Deal', 'Conversation', 'Tools']) assert.equal(await page.getByRole('tab', { name, exact: true }).count(), 0, 'no demo tabs')
  // D1a-2: the stage chip is the only stage control; without leads.edit it cannot open.
  assert.equal(await page.getByRole('button', { name: /stage|move/i }).count(), 1, 'only the stage chip')
  assert.equal(await page.getByTestId('stage-chip').isDisabled(), true, 'view-only: the chip does not open')

  await page.getByRole('link', { name: 'Back to the board' }).click()
  await page.waitForURL((u) => u.pathname === '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  assert.equal(await crmStore(page), demoBefore, 'API mode never writes the demo CRM store')
  assert.deepEqual(state.unexpected, [])
  assert.deepEqual(errors, [])
  await context.close()
})

test('D1a-1 Back keeps the board the lead was opened from (board parameter); browser Back works too', async () => {
  const { context, page } = await openApp({ onLead: async () => ({ status: 200, body: { ...richLead({ id: 'M1', number: 5 }), board: ref(MARKET, 'on_market', 'On Market') } }) })
  await signInTo(page, `/pipeline?board=${MARKET}`)
  await page.locator('[data-card-id="M1"]').click()
  await leadPage(page).waitFor()
  await page.getByRole('link', { name: 'Back to the board' }).click()
  await page.waitForURL((u) => u.pathname === '/pipeline' && u.searchParams.get('board') === MARKET)
  await page.locator('[data-card-id="M1"]').waitFor()
  await page.locator('[data-card-id="M1"]').click()
  await leadPage(page).waitFor()
  await page.goBack()
  await page.waitForURL((u) => u.pathname === '/pipeline' && u.searchParams.get('board') === MARKET)
  await page.locator('[data-card-id="M1"]').waitFor()
  await context.close()
})

test('D1a-1 403 says no access; a refusal is never retried', async () => {
  const { context, page, state } = await openApp({ onLead: async () => ({ status: 403, body: { detail: 'You do not have permission to perform this action.' } }) })
  await signInTo(page, '/pipeline')
  await page.goto(`${BASE}/leads/L1`)
  await page.getByRole('heading', { name: 'No access to leads' }).waitFor()
  assert.equal(state.leadCalls.length, 1, 'a refusal is not retried')
  assert.equal(await leadPage(page).count(), 0)
  await context.close()
})

test('D1a-1 a server failure is retried once, then shown with Try again; Try again loads the lead', async () => {
  let fail = true
  const { context, page, state } = await openApp({ onLead: async () => (fail ? { status: 500, body: { detail: 'Traceback: secret internals' } } : { status: 200, body: richLead() }) })
  await signInTo(page, '/pipeline')
  await page.goto(`${BASE}/leads/L1`)
  await page.getByRole('heading', { name: "The lead couldn't be loaded" }).waitFor()
  assert.equal(state.leadCalls.length, 2, 'one automatic retry')
  assert.doesNotMatch(await page.locator('#content').innerText(), /Traceback/, 'no server internals shown')
  fail = false
  await page.getByRole('button', { name: 'Try again' }).click()
  await leadPage(page).waitFor()
  assert.equal(state.leadCalls.length, 3)
  await context.close()
})

test('D1a-1 an expired access token is refreshed once by the session and the read resent', async () => {
  const { context, page, state } = await openApp({
    onLead: async (_call, n) => (n === 1 ? { status: 401, body: { detail: 'Token expired.', code: 'token_not_valid' } } : { status: 200, body: richLead() }),
  })
  await signInTo(page, '/pipeline')
  const refreshes = state.refreshCalls
  await page.goto(`${BASE}/leads/L1`)
  await leadPage(page).waitFor()
  assert.equal(state.leadCalls.length >= 2, true)
  assert.ok(state.refreshCalls > refreshes, 'the shared refresh ran')
  await context.close()
})

test('D1a-1 when the refresh is refused the session ends and the app returns to sign-in, showing no lead', async () => {
  let expired = false
  const { context, page, state } = await openApp({
    onLead: async () => ({ status: 401, body: { detail: 'Token expired.', code: 'token_not_valid' } }),
    onRefresh: async () => (expired ? { status: 401, body: { detail: 'Token is invalid or expired', code: 'token_not_valid' } } : null),
  })
  await signInTo(page, '/pipeline')
  await page.locator('[data-column-id="st-new"]').waitFor()
  expired = true
  await page.getByRole('link', { name: 'Sales', exact: true }).first().waitFor()
  await page.evaluate(() => window.history.pushState({}, '', '/leads/L1'))
  await page.evaluate(() => window.dispatchEvent(new PopStateEvent('popstate')))
  await page.waitForURL((u) => u.pathname === '/login', { timeout: 8000 })
  assert.equal(await leadPage(page).count(), 0)
  assert.ok(state.leadCalls.length >= 1)
  await context.close()
})

// --- D1a-1 M1: Lead Detail is never stale after a board move ------------------------------------

const leadPosition = (page) => page.getByTestId('lead-position').innerText()
const leadVersion = (page) => leadPage(page).getAttribute('data-lead-version')

test('D1a-1 M1 reopening a lead after a board move reads it again and never shows the old stage', async () => {
  let server = richLead({ stage: NEW, version: 1 })
  const hold = { gate: null }
  const { context, page, state, errors } = await openApp({
    permissions: EDITOR,
    onMove: async () => { server = richLead({ stage: DISC, version: 2 }); return { status: 200, body: server } },
    onView: async (boardId) => (boardId === ACTIVE && server.version === 2 ? { status: 200, body: AFTER } : null),
    onLead: async () => { const answer = { status: 200, body: server }; if (hold.gate) await hold.gate.promise; return answer },
  })
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').click()
  await leadPage(page).waitFor()
  assert.match(await leadPosition(page), /Active Leads · New Leads/)
  assert.equal(await leadVersion(page), '1')
  await page.getByRole('link', { name: 'Back to the board' }).click()
  await page.locator('[data-card-id="L1"]').waitFor()

  await keyboardMove(page, 'L1', 1)
  await until(async () => /Moved to Discovery/.test(await toastText(page)), 'the move confirmed')
  await page.locator('[data-column-id="st-disc"] [data-card-id="L1"]').waitFor()

  // Reopen well inside the app's 60 s cache window; hold the read to see what is shown meanwhile.
  hold.gate = gate()
  const reads = state.leadCalls.length
  await page.locator('[data-column-id="st-disc"] [data-card-id="L1"]').click()
  await page.waitForURL((u) => u.pathname === '/leads/L1')
  await page.getByTestId('lead-loading').waitFor()
  assert.equal(await leadPage(page).count(), 0, 'the cached New Leads copy is not shown as current')
  assert.doesNotMatch(await page.locator('#content').innerText(), /New Leads/)
  assert.equal(state.leadCalls.length, reads + 1, 'a fresh GET')
  hold.gate.open()
  await leadPage(page).waitFor()
  assert.match(await leadPosition(page), /Active Leads · Discovery/)
  assert.equal(await leadVersion(page), '2')
  assert.deepEqual(errors, [])
  await context.close()
})

test('D1a-1 M1 an ambiguous move later confirmed by reconciliation refreshes the open Lead Detail page', async () => {
  let server = leadDetail('L1', 1042, NEW, 3)
  const { context, page, state, errors } = await openApp({ permissions: EDITOR, onMove: async () => 'drop', onLead: async () => ({ status: 200, body: server }) })
  await page.clock.install()
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  await keyboardMove(page, 'L1', 1)
  await page.clock.fastForward(2_500)
  await until(async () => UNRESOLVED_RE.test((await toastText(page)).trim()), 'unresolved', 8000)

  // While the outcome is unknown, open the lead (an unresolved move shows the server's data as is):
  // the server still has it in New Leads.
  await page.locator('[data-card-id="L1"]').click()
  await page.waitForURL((u) => u.pathname === '/leads/L1')
  await leadPage(page).waitFor()
  assert.match(await leadPosition(page), /New Leads/)
  assert.equal(await leadVersion(page), '3')
  const reads = state.leadCalls.length

  server = leadDetail('L1', 1042, DISC, 4) // the POST had been applied
  await page.clock.fastForward(31_000) // the reconciler's first follow-up read confirms the move
  await until(async () => (await leadVersion(page)) === '4', 'the open page was read again', 8000)
  assert.match(await leadPosition(page), /Discovery/)
  assert.equal(state.leadCalls.length, reads + 2, 'the reconciler read, then the page re-read its lead')
  assert.equal(state.moveCalls.length, 1, 'never a second POST')
  assert.deepEqual(errors, [])
  await context.close()
})

// --- D1a-2: the Lead Detail stage picker (cross-board moves) ------------------------------------

const COLD = '0b000000-0000-4000-8000-000000000003'
const DEAD = '0b000000-0000-4000-8000-000000000004'
const RETIRED = '0b000000-0000-4000-8000-00000000000a'
// All seven LEO boards in the backend's order (operations first), with an inactive stage and an
// inactive board; Responding and Resurfaced carry manual_move: false exactly as the backend sends them.
const PICKER_BOARDS = [
  boardItem(OPS_UC, 'under_contract', 'Under Contract', 'operations', 4, [stageItem('op-uc', 'under_contract', 'Under Contract', 0), stageItem('op-esc', 'in_escrow', 'In Escrow', 7)]),
  boardItem(OPS_CANC, 'canceled_and_stuck', 'Canceled & Stuck', 'operations', 5, [stageItem('op-rs', 'resolved_soon', 'Resolved Soon', 0), stageItem('op-canc', 'cancelled', 'Cancelled', 2)]),
  boardItem(OPS_CLOSED, 'closed', 'Closed', 'operations', 6, [stageItem('op-closed', 'closed', 'Closed', 0)]),
  boardItem(ACTIVE, 'active_leads', 'Active Leads', 'sales', 0, [
    stageItem('st-new', 'new_leads', 'New Leads', 0), stageItem('st-disc', 'discovery', 'Discovery', 1), stageItem('st-cm', 'contact_made', 'Contact Made', 2),
    stageItem('st-pre', 'under_contract_pre_operation', 'Under Contract, Pre Operation', 6, HELD),
  ]),
  boardItem(MARKET, 'on_market', 'On Market', 'sales', 1, [stageItem('st-m-new', 'new_leads', 'Market New Leads', 0), stageItem('st-m-old', 'stale', 'Stale Contact', 1, { is_active: false })]),
  boardItem(COLD, 'cold_leads', 'Cold Leads', 'sales', 2, [
    stageItem('cl-unr', 'unresponsive', 'Unresponsive', 0), stageItem('cl-nur', 'nurture', 'Nurture', 1),
    stageItem('cl-resp', 'responding', 'Responding', 2, AI_ONLY('Responding')), stageItem('cl-resf', 'resurfaced', 'Resurfaced', 3, AI_ONLY('Resurfaced')),
  ]),
  boardItem(DEAD, 'dead_leads', 'Dead Leads', 'sales', 3, [stageItem('dl-sold', 'sold', 'Sold', 0), stageItem('dl-ns', 'not_selling', 'Not Selling', 1), stageItem('dl-dead', 'dead', 'Dead', 2)]),
  { ...boardItem(RETIRED, 'retired', 'Retired Board', 'sales', 9, [stageItem('rt-x', 'x', 'Retired Contact', 0)]), is_active: false },
]
const C_LOW = fopt(21, 'low_equity', 'Low equity')
const C_PRICE = fopt(22, 'price_too_high', 'Price too high')
const D_SOLD = fopt(31, 'sold', 'Sold')
const D_NS = fopt(32, 'not_selling', 'Not Selling')
const D_OTHER = fopt(33, 'other', 'Other reason')
const choiceField = (name, options) => ({ name, type: 'choice', required: 'yes', required_when: null, otherwise_required: null, depends_on: null, options })
const PICKER_FORMS = {
  gates: [
    { key: 'cold', supported: true, refusal_code: null, form: { fields: [choiceField('reason', [C_LOW, C_PRICE])] } },
    { key: 'dead', supported: true, refusal_code: null, form: { fields: [choiceField('reason', [D_SOLD, D_NS, D_OTHER]),
      { name: 'note', type: 'text', required: 'no', required_when: null, otherwise_required: null, depends_on: null, options: null }] } },
    formsWith().gates[2],
  ],
}
function MARKET_REF() { return ref(MARKET, 'on_market', 'On Market') }
const COLD_REF = ref(COLD, 'cold_leads', 'Cold Leads')
const DEAD_REF = ref(DEAD, 'dead_leads', 'Dead Leads')
/** L1 as the server would answer after a move to `stage` on `board`. */
const leadAt = (board, stage, version) => ({ ...leadDetail('L1', 1042, stage, version), board })
const formRequired = (key, requires = ['reason']) => ({ status: 409, body: { detail: 'This move needs its form.', code: 'move_form_required', gate: { key, supported: true, requires } } })

const chip = (page) => page.getByTestId('stage-chip')
const picker = (page) => page.getByTestId('stage-picker')
const pickerInput = (page) => picker(page).getByRole('combobox', { name: 'Search every column' })
const pickerBoards = (page) => picker(page).getByTestId('picker-board').evaluateAll((els) => els.map((e) => [e.dataset.boardId, e.getAttribute('aria-pressed'), [...e.querySelectorAll('span')].map((x) => x.textContent).join(' ')]))
/** The listed columns: [stage id, block ('' when selectable), NEXT, highlighted]. */
const pickerOptions = (page) => picker(page).locator('[role=option]').evaluateAll((els) => els.map((e) => [e.dataset.stageId, e.dataset.block ?? '', e.dataset.next === 'true', e.getAttribute('aria-selected') === 'true']))
const highlightedId = async (page) => (await pickerOptions(page)).find((o) => o[3])?.[0] ?? null
const enterHint = (page) => picker(page).getByTestId('picker-enter-hint').innerText()
const openPicker = async (page) => { await chip(page).click(); await picker(page).waitFor() }
const pickerClosed = async (page) => (await picker(page).count()) === 0 || !(await picker(page).isVisible())

/** The API Lead Detail of L1 (Active Leads / Discovery, version 4); the server's lead follows 200 answers. */
async function pickerApp(onMove = async () => null, extra = {}) {
  const box = { lead: leadDetail('L1', 1042, DISC, 4) }
  const app = await openApp({
    permissions: EDITOR, boards: PICKER_BOARDS, moveForms: PICKER_FORMS,
    onLead: async () => ({ status: 200, body: box.lead }),
    onMove: async (call, n) => {
      const answer = await onMove(call, n)
      if (answer && answer !== 'drop' && answer.status === 200) box.lead = answer.body
      return answer
    },
    ...extra,
  })
  if (extra.clock) await app.page.clock.install()
  await signInTo(app.page, '/leads/L1')
  await leadPage(app.page).waitFor()
  return { ...app, box }
}

test('D1a-2 the stage chip opens the picker beneath it: focused, empty search; Escape and an outside click close it with nothing sent', async () => {
  const { context, page, state, errors } = await pickerApp()
  assert.equal(await chip(page).getAttribute('aria-label'), 'Stage: Active Leads, Discovery. Change stage')
  const before = await crmStore(page)
  await openPicker(page)
  const chipBox = await chip(page).boundingBox()
  const popBox = await picker(page).boundingBox()
  assert.ok(popBox.y >= chipBox.y + chipBox.height - 1, 'opens beneath the chip')
  assert.equal(await pickerInput(page).getAttribute('placeholder'), 'Search every column…')
  assert.equal(await pickerInput(page).evaluate((el) => el === document.activeElement), true, 'the search is focused')
  assert.equal(await picker(page).getByTestId('picker-hints').innerText().then((t) => t.replace(/\s+/g, ' ')), '↑↓ column ←→ board ⏎ Move to Contact Made')
  assert.equal(state.boardListCalls, 1, 'destinations come from GET boards/')
  assert.equal(await picker(page).getByRole('button', { name: /archive|delete/i }).count(), 0, 'no Archive or Delete here')

  await pickerInput(page).fill('nur')
  await page.keyboard.press('Escape')
  await until(() => pickerClosed(page), 'closed by Escape')
  await openPicker(page)
  assert.equal(await pickerInput(page).inputValue(), '', 'the search starts empty again')
  assert.equal(await highlightedId(page), 'st-cm')

  await page.mouse.click(1500, 850) // outside
  await until(() => pickerClosed(page), 'closed by an outside click')
  assert.equal(state.moveCalls.length, 0)
  assert.equal(await crmStore(page), before, 'demo data untouched')
  assert.deepEqual(errors, [])
  await context.close()
})

test('D1a-2 boards in LEO order with HERE; NOW, NEXT, AI ONLY and the Pre-dispo hold come from the server\'s stages; inactive ones are not offered', async () => {
  const { context, page, state } = await pickerApp()
  await openPicker(page)
  const boards = await pickerBoards(page)
  assert.deepEqual(boards.map((b) => b[2]), ['Active Leads Here', 'On Market', 'Cold Leads', 'Dead Leads', 'Under Contract', 'Canceled & Stuck', 'Closed'], 'inactive Retired Board hidden')
  assert.deepEqual(boards.map((b) => b[1]), ['true', 'false', 'false', 'false', 'false', 'false', 'false'])
  assert.equal(await picker(page).getByTestId('picker-board-heading').textContent(), 'Active Leads')
  assert.deepEqual(await pickerOptions(page), [
    ['st-new', '', false, false], ['st-disc', 'current', false, false], ['st-cm', '', true, true], ['st-pre', 'hold', false, false],
  ])
  assert.match(await picker(page).locator('[data-stage-id="st-disc"]').textContent(), /^DiscoveryNow /)
  assert.match(await picker(page).locator('[data-stage-id="st-cm"]').textContent(), /^Contact MadeNext$/)

  await picker(page).locator('[data-board-id="' + MARKET + '"]').click()
  assert.deepEqual((await pickerOptions(page)).map((o) => o[0]), ['st-m-new'], 'the inactive Stale Contact is not offered')
  await picker(page).locator('[data-board-id="' + COLD + '"]').click()
  assert.deepEqual(await pickerOptions(page), [
    ['cl-unr', '', false, true], ['cl-nur', '', false, false], ['cl-resp', 'automation', false, false], ['cl-resf', 'automation', false, false],
  ])
  assert.match(await picker(page).locator('[data-stage-id="cl-resp"]').textContent(), /^RespondingAI only \(Leads enter Responding through automation only\.\)$/, 'the server\'s sentence')
  assert.equal(await picker(page).locator('[data-stage-id="cl-resp"]').getAttribute('aria-disabled'), 'true')

  // Greyed columns do nothing when clicked: NOW, AI ONLY, the hold.
  await picker(page).locator('[data-stage-id="cl-resp"]').click({ force: true }) // greyed: a click still reaches it
  await picker(page).locator('[data-board-id="' + ACTIVE + '"]').click()
  await picker(page).locator('[data-stage-id="st-disc"]').click({ force: true }) // greyed: a click still reaches it
  await picker(page).locator('[data-stage-id="st-pre"]').click({ force: true }) // greyed: a click still reaches it
  assert.equal(await picker(page).isVisible(), true, 'still open')
  assert.equal(state.moveCalls.length, 0, 'nothing sent')
  await context.close()
})

test('D1a-2 keyboard: ↑↓ walk the selectable columns, ←→ the boards; Enter moves to the highlighted column once', async () => {
  const { context, page, state } = await pickerApp(async () => ({ status: 200, body: leadAt(COLD_REF, ref('cl-nur', 'nurture', 'Nurture'), 5) }))
  await openPicker(page)
  await page.keyboard.press('ArrowUp')
  assert.equal(await highlightedId(page), 'st-new', 'NOW is skipped')
  await page.keyboard.press('ArrowUp')
  assert.equal(await highlightedId(page), 'st-new', 'stops at the top')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  assert.equal(await highlightedId(page), 'st-cm', 'stops before the greyed hold')
  await page.keyboard.press('ArrowRight')
  assert.equal(await picker(page).getByTestId('picker-board-heading').textContent(), 'On Market')
  await page.keyboard.press('ArrowRight')
  assert.equal(await highlightedId(page), 'cl-unr')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  assert.equal(await highlightedId(page), 'cl-nur', 'AI ONLY columns are never highlighted')
  assert.equal(await enterHint(page), '⏎ Move to Nurture')
  await page.keyboard.press('Enter')
  await until(async () => state.moveCalls.length === 1, 'sent')
  assert.deepEqual(state.moveCalls[0].body, { expected_version: 4, board: COLD, stage: 'cl-nur' }, 'the destination board and stage, the current version, no form')
  await until(async () => (await leadVersion(page)) === '5', 'the page shows the server\'s lead')
  assert.equal(await chip(page).getAttribute('aria-label'), 'Stage: Cold Leads, Nurture. Change stage')
  await until(async () => /Moved to Nurture/.test(await toastText(page)), 'reported')
  assert.equal(state.moveCalls.length, 1, 'one POST')
  await context.close()
})

test('D1a-2 search covers every board: groups in board order, a count per board, the first selectable match highlighted', async () => {
  const { context, page, state } = await pickerApp(async () => ({ status: 200, body: leadAt(MARKET_REF(), ref('st-m-new', 'new_leads', 'Market New Leads'), 5) }))
  await openPicker(page)
  await pickerInput(page).fill('new')
  const groups = await picker(page).getByTestId('picker-group').evaluateAll((els) => els.map((e) => [e.dataset.boardId, [...e.querySelectorAll('[role=option]')].map((o) => o.dataset.stageId)]))
  assert.deepEqual(groups, [[ACTIVE, ['st-new']], [MARKET, ['st-m-new']]])
  assert.deepEqual(await picker(page).getByTestId('picker-board-count').allInnerTexts(), ['1', '1', '0', '0', '0', '0', '0'])
  assert.equal(await highlightedId(page), 'st-new')
  await page.keyboard.press('ArrowDown')
  assert.equal(await highlightedId(page), 'st-m-new', '↓ crosses into the next group')

  await pickerInput(page).fill('RESP')
  assert.deepEqual((await pickerOptions(page)).map((o) => [o[0], o[1]]), [['cl-unr', ''], ['cl-resp', 'automation']], 'case-insensitive; greyed matches listed')
  await pickerInput(page).fill('resurf')
  assert.equal(await highlightedId(page), null)
  assert.equal(await enterHint(page), '⏎ Move to …')
  await page.keyboard.press('Enter')
  await pickerInput(page).fill('zzz')
  assert.match(await picker(page).getByTestId('picker-no-match').innerText(), /No column matches “zzz”/)
  await page.keyboard.press('Enter')
  assert.equal(state.moveCalls.length, 0, 'Enter with nothing selectable sends nothing')

  await pickerInput(page).fill('market')
  await picker(page).locator('[data-stage-id="st-m-new"]').click()
  await until(async () => state.moveCalls.length === 1, 'a click moves too')
  assert.deepEqual(state.moveCalls[0].body, { expected_version: 4, board: MARKET, stage: 'st-m-new' })
  await until(() => pickerClosed(page), 'closed')
  await context.close()
})

test('D1a-2 Cold: the plain move asks for the form; the dialog opens with nothing chosen; ONE new POST with the form and a request id', async () => {
  const { context, page, state } = await pickerApp(async (call, n) => (n === 1 ? formRequired('cold') : { status: 200, body: leadAt(COLD_REF, ref('cl-unr', 'unresponsive', 'Unresponsive'), 5) }))
  await openPicker(page)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await dialog(page).waitFor()
  assert.deepEqual(state.moveCalls[0].body, { expected_version: 4, board: COLD, stage: 'cl-unr' })
  assert.equal(await dialog(page).getByRole('heading').first().innerText(), 'Move to Unresponsive')
  await until(async () => (await optionLabels(page, 'reason')).length === 3, 'loaded')
  assert.equal(await dialog(page).locator('[data-field="reason"] select').inputValue(), '', 'Cold opens with nothing chosen')
  assert.equal(await fieldShown(page, 'note'), 0, 'Cold has no note')
  await page.waitForTimeout(300)
  assert.equal(state.moveCalls.length, 1, 'no automatic retry')
  await submitDialog(page)
  assert.equal(await fieldError(page, 'reason'), 'Choose a reason.')
  assert.equal(state.moveCalls.length, 1)
  await choose(page, 'reason', 'Price too high')
  await submitDialog(page)
  await until(async () => state.moveCalls.length === 2, 'sent with the form')
  const body = state.moveCalls[1].body
  assert.deepEqual({ ...body, request_id: 'x' }, { expected_version: 4, board: COLD, stage: 'cl-unr', form: { gate: 'cold', reason: C_PRICE.id }, request_id: 'x' })
  assert.match(body.request_id, UUID4)
  await until(async () => (await dialog(page).count()) === 0, 'closed')
  await until(async () => (await leadVersion(page)) === '5', 'refetched')
  assert.equal(state.moveCalls.length, 2)
  await context.close()
})

test('D1a-2 Dead: Sold opens with Sold chosen, Dead with nothing; Cancel sends nothing; a note is trimmed', async () => {
  const { context, page, state } = await pickerApp(async (call) => (call.body.form ? { status: 200, body: leadAt(DEAD_REF, ref('dl-dead', 'dead', 'Dead'), 5) } : formRequired('dead')))
  await openPicker(page)
  await picker(page).locator(`[data-board-id="${DEAD}"]`).click()
  await picker(page).locator('[data-stage-id="dl-sold"]').click()
  await dialog(page).waitFor()
  await until(async () => (await optionLabels(page, 'reason')).length === 4, 'loaded')
  assert.equal(await dialog(page).locator('[data-field="reason"] select').inputValue(), D_SOLD.id, 'Sold preselected')
  await dialog(page).getByRole('button', { name: 'Cancel' }).click()
  await until(async () => (await dialog(page).count()) === 0, 'cancelled')
  assert.equal(state.moveCalls.length, 1, 'Cancel sends nothing')
  assert.equal(await chip(page).isEnabled(), true, 'the lead is not locked after a refusal')

  await openPicker(page)
  await picker(page).locator(`[data-board-id="${DEAD}"]`).click()
  await picker(page).locator('[data-stage-id="dl-ns"]').click()
  await until(async () => (await optionLabels(page, 'reason')).length === 4, 'loaded')
  assert.equal(await dialog(page).locator('[data-field="reason"] select').inputValue(), D_NS.id, 'Not Selling preselected')
  await dialog(page).getByRole('button', { name: 'Cancel' }).click()
  await until(async () => (await dialog(page).count()) === 0, 'cancelled')

  await openPicker(page)
  await picker(page).locator(`[data-board-id="${DEAD}"]`).click()
  await picker(page).locator('[data-stage-id="dl-dead"]').click()
  await until(async () => (await optionLabels(page, 'reason')).length === 4, 'loaded')
  assert.equal(await dialog(page).locator('[data-field="reason"] select').inputValue(), '', 'Dead: nothing chosen')
  await choose(page, 'reason', 'Other reason')
  await dialog(page).locator('[data-field="note"] textarea').fill('  Passed away  ')
  await submitDialog(page)
  await until(async () => state.moveCalls.length === 4, 'sent')
  assert.deepEqual(state.moveCalls[3].body.form, { gate: 'dead', reason: D_OTHER.id, note: 'Passed away' })
  assert.match(state.moveCalls[3].body.request_id, UUID4)
  await until(async () => (await leadVersion(page)) === '5', 'refetched')
  await context.close()
})

test('D1a-2 Cancelled from the Lead Detail: "Move to Cancelled"; Title Issues sends reason null', async () => {
  const { context, page, state } = await pickerApp(async (call) => (call.body.form ? { status: 200, body: leadAt(CANC_BOARD, CANC, 5) } : formRequired('cancelled', ['category'])))
  await openPicker(page)
  await pickerInput(page).fill('cancel')
  await page.keyboard.press('Enter')
  await dialog(page).waitFor()
  assert.equal(await dialog(page).getByRole('heading').first().innerText(), 'Move to Cancelled')
  await until(async () => (await optionLabels(page, 'category')).length === 3, 'loaded')
  await choose(page, 'category', 'Title Issues')
  await submitDialog(page)
  await until(async () => state.moveCalls.length === 2, 'sent')
  assert.deepEqual(state.moveCalls[1].body.form, { gate: 'cancelled', category: TITLE.id, reason: null })
  assert.equal(state.moveCalls[1].body.board, OPS_CANC)
  await until(async () => (await leadVersion(page)) === '5', 'refetched')
  await context.close()
})

test('D1a-2 an unanswered POST is settled by reading the lead at the destination, never resent', async () => {
  // Confirmed: the read finds L1 on Cold Leads / Nurture at version 5.
  {
    const { context, page, state, box } = await pickerApp(async () => { box.lead = leadAt(COLD_REF, ref('cl-nur', 'nurture', 'Nurture'), 5); return 'drop' })
    await openPicker(page)
    await picker(page).locator(`[data-board-id="${COLD}"]`).click()
    await picker(page).locator('[data-stage-id="cl-nur"]').click()
    await until(async () => /Moved to Nurture \(confirmed after a connection problem\)/.test(await toastText(page)), 'confirmed by a read', 8000)
    await until(async () => (await leadVersion(page)) === '5', 'shown')
    assert.equal(state.moveCalls.length, 1, 'never resent')
    await context.close()
  }
  // Unresolved: the read still shows the old state; the lead stays locked; Check again confirms.
  {
    const { context, page, state, box } = await pickerApp(async () => 'drop', { clock: true })
    await openPicker(page)
    await picker(page).locator(`[data-board-id="${COLD}"]`).click()
    await picker(page).locator('[data-stage-id="cl-nur"]').click()
    await page.clock.fastForward(2_500)
    await page.getByTestId('lead-move-unresolved').waitFor({ timeout: 8000 })
    assert.equal(await chip(page).isDisabled(), true, 'locked while the outcome is unknown')
    const reads = state.leadCalls.length
    box.lead = leadAt(COLD_REF, ref('cl-nur', 'nurture', 'Nurture'), 5)
    await page.getByTestId('lead-move-unresolved').getByRole('button', { name: 'Check again' }).click()
    await until(async () => (await page.getByTestId('lead-move-unresolved').count()) === 0, 'released', 8000)
    await until(async () => (await leadVersion(page)) === '5', 'shown')
    assert.ok(state.leadCalls.length > reads, 'settled by reading')
    assert.equal(state.moveCalls.length, 1, 'never a second POST')
    assert.equal(await chip(page).isEnabled(), true)
    await context.close()
  }
})

test('D1a-2 refusals are never moves: version conflict re-reads the lead; automation-only and the hold explain; 403 stops moving', async () => {
  const answers = [
    { status: 409, body: { detail: 'Someone else changed it.', code: 'version_conflict' } },
    { status: 409, body: { detail: 'Leads enter Responding through automation only, so the lead was not moved.', code: 'stage_automation_only', gate: null,
      stage: { id: 'cl-nur', board: COLD, key: 'nurture', name: 'Nurture', manual_move: false } } },
    { status: 409, body: { detail: 'Moves into Under Contract, Pre Operation are refused while Pre-Operation hold is off.', code: 'pre_operation_hold_off', gate: { key: 'pre_operation_hold', requires: [] } } },
    { status: 403, body: { detail: 'You do not have permission to perform this action.', code: 'not_authorized' } },
  ]
  const { context, page, state, box } = await pickerApp(async (_call, n) => answers[n - 1])
  const moveTo = async (stageId, boardId = ACTIVE) => {
    await openPicker(page)
    await picker(page).locator(`[data-board-id="${boardId}"]`).click()
    await picker(page).locator(`[data-stage-id="${stageId}"]`).click()
  }
  const reads = state.leadCalls.length
  box.lead = leadDetail('L1', 1042, DISC, 6) // changed by someone else
  await moveTo('st-cm')
  await until(async () => /^Someone else changed this lead, so it was not moved\./.test(await toastText(page)), 'conflict')
  await until(async () => (await leadVersion(page)) === '6', 'the lead was read again')
  assert.ok(state.leadCalls.length > reads)

  await moveTo('cl-nur', COLD) // a server whose rule the board list does not show yet
  await until(async () => /^Leads enter Responding through automation only, so the lead was not moved\.$/.test((await toastText(page)).trim()), 'automation only')
  assert.equal(await chip(page).getAttribute('aria-label'), 'Stage: Active Leads, Discovery. Change stage', 'not moved')

  // The hold column is greyed out here; the server's refusal is still reported if a move reaches it
  // (an old snapshot): simulated by a plain stage whose answer is the hold refusal.
  await moveTo('st-new')
  await until(async () => /^Moves into Under Contract, Pre Operation are refused while Pre-Operation hold is off\.$/.test((await toastText(page)).trim()), 'hold')

  await moveTo('st-new')
  await until(async () => /permission/i.test(await toastText(page)), 'permission')
  await until(async () => chip(page).isDisabled(), 'no more moves for the session')
  assert.equal(state.moveCalls.length, 4, 'each refusal was one POST, none resent')
  assert.deepEqual(state.moveCalls.map((c) => c.body.expected_version), [4, 6, 6, 6], 'the version shown, then the re-read one')
  await context.close()
})

test('D1a-2 without leads.edit the chip shows the stage but cannot open the picker; no board list is read for it', async () => {
  const { context, page, state } = await pickerApp(async () => null, { permissions: VIEW_ONLY })
  assert.equal(await chip(page).isDisabled(), true)
  assert.equal(await chip(page).getAttribute('title'), "You don't have permission to move leads.")
  assert.equal(state.boardListCalls, 0)
  await context.close()
})

test('D1a-2 a Lead Detail move locks the lead everywhere without a ghost card; the board then shows the server\'s board', async () => {
  const g = gate()
  const box = { lead: leadDetail('L1', 1042, DISC, 4), moved: false }
  const atDisc = { ...VIEWS[ACTIVE], columns: VIEWS[ACTIVE].columns.map((c) => (c.id === 'st-disc' ? { ...c, count: 1, cards: [card('L1', 1042, { name: 'Jane Doe', stage: DISC, version: 4 })] }
    : c.id === 'st-new' ? { ...c, count: 119, cards: [c.cards[1]] } : c)) }
  const afterMove = { ...atDisc, columns: atDisc.columns.map((c) => (c.id === 'st-disc' ? { ...c, count: 0, cards: [] } : c)) }
  const { context, page, state, errors } = await openApp({
    permissions: EDITOR, boards: PICKER_BOARDS, moveForms: PICKER_FORMS,
    onView: async (boardId) => (boardId === ACTIVE ? { status: 200, body: box.moved ? afterMove : atDisc } : null),
    onLead: async () => ({ status: 200, body: box.lead }),
    onMove: async () => {
      await g.promise
      box.lead = leadAt(MARKET_REF(), ref('st-m-new', 'new_leads', 'Market New Leads'), 5)
      box.moved = true
      return { status: 200, body: box.lead }
    },
  })
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L1"]').click()
  await page.waitForURL((u) => u.pathname === '/leads/L1')
  await leadPage(page).waitFor()
  await openPicker(page)
  await picker(page).locator(`[data-board-id="${MARKET}"]`).click()
  await picker(page).locator('[data-stage-id="st-m-new"]').click()
  await until(async () => state.moveCalls.length === 1, 'sent')
  assert.match(await chip(page).innerText(), /Moving…/)
  assert.equal(await chip(page).isDisabled(), true, 'no second move from this page')

  await page.goBack()
  await page.waitForURL((u) => u.pathname === '/pipeline')
  await page.locator('[data-card-id="L1"]').waitFor()
  assert.deepEqual(await colCards(page, 'st-disc'), ['L1'], 'still where the server has it: no ghost card anywhere')
  assert.deepEqual(await pending(page), ['L1'], 'shown as moving')
  assert.equal((await draggables(page)).includes('L1'), false, 'cannot be dragged meanwhile')
  const views = state.viewCalls.length

  g.open()
  await until(async () => (await colCards(page, 'st-disc')).length === 0, 'the server\'s board after the move')
  assert.ok(state.viewCalls.length > views, 'the board views were invalidated and read again')
  assert.deepEqual(await pending(page), [])
  assert.equal(state.moveCalls.length, 1)
  assert.deepEqual(errors, [])
  await context.close()
})

test('D1a-2b restrictions follow move_restriction: Pre Dispo greyed with the server\'s sentence; without metadata the same keys are offered', async () => {
  {
    const { context, page, state } = await pickerApp()
    await openPicker(page)
    const pre = picker(page).locator('[data-stage-id="st-pre"]')
    assert.equal(await pre.getAttribute('data-block'), 'hold')
    assert.equal(await pre.getAttribute('aria-disabled'), 'true')
    assert.equal(await pre.getAttribute('title'), HOLD_DETAIL)
    await pre.click({ force: true }) // greyed: a click still reaches it
    await pickerInput(page).fill('pre operation')
    assert.deepEqual(await pickerOptions(page), [['st-pre', 'hold', false, false]], 'found by search, still greyed, never highlighted')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    assert.equal(await enterHint(page), '⏎ Move to …')
    assert.equal(state.moveCalls.length, 0, 'no POST for a restricted column')
    await context.close()
  }
  {
    // A server that restricts nothing on these keys (and an AI-only column turned ordinary): offered;
    // whatever the server then answers is shown. No stage key or name is special in the client.
    const open = PICKER_BOARDS.map((b) => ({ ...b, stages: b.stages.map((st) => (['st-pre', 'cl-resp'].includes(st.id) ? { ...st, manual_move: true, move_restriction: null } : st)) }))
    const { context, page, state } = await pickerApp(async () => ({ status: 409, body: { detail: HOLD_DETAIL, code: 'pre_operation_hold_off', gate: { key: 'pre_operation_hold', requires: [] } } }), { boards: open })
    await openPicker(page)
    assert.equal(await picker(page).locator('[data-stage-id="st-pre"]').getAttribute('data-block'), null)
    await picker(page).locator(`[data-board-id="${COLD}"]`).click()
    assert.equal(await picker(page).locator('[data-stage-id="cl-resp"]').getAttribute('data-block'), null)
    assert.equal(await picker(page).locator('[data-stage-id="cl-resf"]').getAttribute('data-block'), 'automation', 'its own metadata still applies')
    await picker(page).locator(`[data-board-id="${ACTIVE}"]`).click()
    await picker(page).locator('[data-stage-id="st-pre"]').click()
    await until(async () => state.moveCalls.length === 1, 'sent: the server decides')
    assert.deepEqual(state.moveCalls[0].body, { expected_version: 4, board: ACTIVE, stage: 'st-pre' })
    await until(async () => (await toastText(page)).trim() === HOLD_DETAIL, 'its refusal shown, not a move')
    assert.equal(await chip(page).getAttribute('aria-label'), 'Stage: Active Leads, Discovery. Change stage')
    await context.close()
  }
})

// --- D2.2c-4: the Under Contract hand-off ---------------------------------------------------------

// The ten built-in deal types (backend deal_types.DEFAULTS); Retail Listing is the listing type.
const UC_TYPES = [
  ['novation', 'Novation'], ['cash', 'Cash'], ['creative', 'Creative'], ['wholetail', 'Wholetail'], ['fix_and_flip', 'Fix and Flip'],
  ['buy_and_hold', 'Buy and Hold'], ['jv', 'JV'], ['retail_listing', 'Retail Listing'], ['cash_mls', 'Cash MLS'], ['pending_on_hold_future', 'Pending / On Hold / Future'],
].map(([key, label], i) => fopt(400 + i, key, label, { position: i, contract_fields: key !== 'retail_listing', listing_fields: key === 'retail_listing' }))
const UC_TYPE = (key) => UC_TYPES.find((t) => t.key === key)
const M_ANA = fopt(501, 'ana', 'Ana Dispo')
const M_BEN = fopt(502, 'ben', 'Ben Both')
const M_CAL = fopt(503, 'cal', 'Cal TC')
const ucField = (name, type, required, over = {}) => ({ name, type, required, required_when: null, otherwise_required: null, depends_on: null, options: null, applies_when: null, default: null, ...over })
const ucWhen = (flag) => ({ field: 'deal_type', option_flag: flag })
/** GET move-forms/ with the Under Contract form exactly as move_forms._forms() builds it (plus the other gates). */
const handoffForms = ({ dispoDefault = M_ANA.id, tcDefault = M_CAL.id } = {}) => ({
  gates: [
    { key: 'under_contract', supported: true, refusal_code: null, form: { fields: [
      ucField('deal_type', 'choice', 'yes', { options: UC_TYPES }),
      ucField('contract_price', 'decimal', 'yes', { applies_when: ucWhen('contract_fields') }),
      ucField('listed_at', 'decimal', 'yes', { applies_when: ucWhen('listing_fields') }),
      ucField('projected_fee', 'decimal', 'yes'),
      ucField('scheduled_closing_date', 'date', 'no'),
      ucField('contract_sent_on', 'date', 'no', { applies_when: ucWhen('contract_fields') }),
      ucField('listing_agreement_sent_on', 'date', 'no', { applies_when: ucWhen('listing_fields') }),
      ucField('dispo', 'member', 'conditional', { options: [M_ANA, M_BEN], required_when: ucWhen('contract_fields'), otherwise_required: 'no', default: dispoDefault }),
      ucField('tc', 'member', 'yes', { options: [M_BEN, M_CAL], default: tcDefault }),
      ucField('note', 'text', 'no'),
    ] } },
    ...PICKER_FORMS.gates,
  ],
})
const UC_REF = ref(OPS_UC, 'under_contract', 'Under Contract')
const OP_UC = ref('op-uc', 'under_contract', 'Under Contract')
const openDeal = (over = {}) => ({
  id: uid(900), deal_type: { id: UC_TYPE('retail_listing').id, key: 'retail_listing', label: 'Retail Listing' }, status: 'open',
  contract_price: null, listed_at: '249900.00', projected_fee: '12500.00', scheduled_closing_date: '2027-02-15',
  contract_sent_on: null, listing_agreement_sent_on: '2027-01-06', opened_at: '2026-12-30T15:30:00Z', ...over,
})
const handedOff = (deal = openDeal()) => ({ status: 200, body: { ...leadAt(UC_REF, OP_UC, 5), current_deal: deal, seats: [{ role: 'tc', membership_id: M_CAL.id, assigned_at: '2026-12-30T15:30:00Z' }] } })
const fieldValue = (page, name) => dialog(page).locator(`[data-field="${name}"] select, [data-field="${name}"] input, [data-field="${name}"] textarea`).inputValue()
const fill = (page, name, value) => dialog(page).locator(`[data-field="${name}"] input, [data-field="${name}"] textarea`).fill(value)
const shownFields = (page) => dialog(page).locator('[data-field]').evaluateAll((els) => els.map((e) => e.dataset.field))
const dealText = (page, field) => page.locator(`[data-testid=lead-deal] [data-deal-field="${field}"]`).innerText()
const toUnderContract = async (page, stageId = 'op-uc') => {
  await openPicker(page)
  await picker(page).locator(`[data-board-id="${OPS_UC}"]`).click()
  await picker(page).locator(`[data-stage-id="${stageId}"]`).click()
}

test('D2.2c-4 Lead Detail: a Sales lead into Under Contract opens "Move to Under Contract" with nothing sent; the server form, defaults and variants', async () => {
  const { context, page, state, errors } = await pickerApp(async () => handedOff(), { moveForms: handoffForms() })
  assert.equal(await page.getByTestId('lead-deal').innerText().then((t) => t.includes('No deal yet.')), true, 'no current deal yet')
  await toUnderContract(page)
  await dialog(page).waitFor()
  assert.equal(await dialog(page).getByRole('heading').first().innerText(), 'Move to Under Contract')
  assert.equal(await dialog(page).getAttribute('data-gate'), 'under_contract')
  assert.equal(state.moveCalls.length, 0, 'the hand-off form comes first: no plain POST')
  await until(async () => (await optionLabels(page, 'deal_type')).length === 11, 'the deal types from the server')
  assert.deepEqual(await optionLabels(page, 'deal_type'), ['Choose…', ...UC_TYPES.map((t) => t.label)], 'all ten, in the server order')
  assert.deepEqual(await optionLabels(page, 'dispo'), ['Choose a member…', 'Ana Dispo', 'Ben Both'], 'eligible members only')
  assert.deepEqual(await optionLabels(page, 'tc'), ['Choose a member…', 'Ben Both', 'Cal TC'])
  assert.deepEqual([await fieldValue(page, 'dispo'), await fieldValue(page, 'tc')], [M_ANA.id, M_CAL.id], 'the H5 defaults preselected')
  assert.deepEqual(await shownFields(page), ['deal_type', 'projected_fee', 'scheduled_closing_date', 'dispo', 'tc', 'note'], 'the variant fields wait for a deal type')

  await submitDialog(page)
  assert.equal(await fieldError(page, 'deal_type'), 'Choose a deal type.')
  assert.equal(await fieldError(page, 'projected_fee'), 'Projected fee is required.')
  assert.equal(state.moveCalls.length, 0, 'nothing sent while required fields are empty')

  await choose(page, 'deal_type', 'Cash')
  assert.deepEqual(await shownFields(page), ['deal_type', 'contract_price', 'projected_fee', 'scheduled_closing_date', 'contract_sent_on', 'dispo', 'tc', 'note'])
  assert.equal(await dialog(page).locator('[data-field="dispo"] label').textContent(), 'Dispo (required)')
  await fill(page, 'contract_price', '185,000')
  await choose(page, 'deal_type', 'Retail Listing')
  assert.deepEqual(await shownFields(page), ['deal_type', 'listed_at', 'projected_fee', 'scheduled_closing_date', 'listing_agreement_sent_on', 'dispo', 'tc', 'note'], 'Retail Listing: Listed at instead')
  assert.equal(await dialog(page).locator('[data-field="listed_at"] label').textContent(), 'Listed at (required)')
  assert.equal(await dialog(page).locator('[data-field="dispo"] label').textContent(), 'Dispo', 'optional for Retail Listing')
  await fill(page, 'listed_at', '$249,900')
  await fill(page, 'projected_fee', '12500')
  await fill(page, 'scheduled_closing_date', '2027-02-15')
  await fill(page, 'listing_agreement_sent_on', '2027-01-06')
  await choose(page, 'dispo', 'Choose a member…')
  await fill(page, 'note', '  Listing signed  ')
  await submitDialog(page)

  await until(async () => state.moveCalls.length === 1, 'sent once')
  const { body } = state.moveCalls[0]
  assert.deepEqual(Object.keys(body), ['expected_version', 'board', 'stage', 'form', 'request_id'])
  assert.deepEqual({ ...body, request_id: 'x' }, {
    expected_version: 4, board: OPS_UC, stage: 'op-uc', request_id: 'x',
    form: { gate: 'under_contract', deal_type: UC_TYPE('retail_listing').id, listed_at: '249900', projected_fee: '12500', scheduled_closing_date: '2027-02-15', listing_agreement_sent_on: '2027-01-06', tc: M_CAL.id, note: 'Listing signed' },
  }, 'no contract price (typed earlier), no Dispo')
  assert.match(body.request_id, UUID4)
  await until(async () => (await dialog(page).count()) === 0, 'closed')
  await until(async () => (await leadVersion(page)) === '5', 'the lead read again')
  assert.equal(await dealText(page, 'deal_type'), 'Retail Listing')
  assert.equal(await dealText(page, 'status'), 'Open')
  assert.equal(await dealText(page, 'listed_at'), '$249,900')
  assert.equal(await page.locator('[data-deal-field="contract_price"]').count(), 0, 'Listed at instead of the contract price')
  assert.equal(await dealText(page, 'projected_fee'), '$12,500')
  assert.equal(await dealText(page, 'scheduled_closing_date'), 'Feb 15, 2027')
  assert.equal(await dealText(page, 'listing_agreement_sent_on'), 'Jan 6, 2027')
  assert.equal(await dealText(page, 'opened_at'), 'Dec 30, 2026')
  assert.ok((await page.getByTestId('lead-seats').innerText()).includes('TC'), 'the seats are the server\'s')
  assert.equal(state.moveCalls.length, 1, 'never resent')
  assert.deepEqual(state.unexpected, [])
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.2c-4 Lead Detail: Cancel, Escape and the close button send nothing; a contract deal sends the contract fields and Dispo', async () => {
  const { context, page, state } = await pickerApp(async () => handedOff(openDeal({ deal_type: { id: UC_TYPE('cash').id, key: 'cash', label: 'Cash' }, contract_price: '185000.00', listed_at: null, contract_sent_on: '2027-01-04', listing_agreement_sent_on: null })), { moveForms: handoffForms({ dispoDefault: null, tcDefault: null }) })
  for (const close of [
    () => dialog(page).getByRole('button', { name: 'Cancel' }).click(),
    () => page.keyboard.press('Escape'),
    () => dialog(page).getByRole('button', { name: 'Close' }).click(),
  ]) {
    await toUnderContract(page, 'op-esc')
    await dialog(page).waitFor()
    await until(async () => (await optionLabels(page, 'deal_type')).length === 11, 'loaded')
    await choose(page, 'deal_type', 'Novation')
    await close()
    await until(async () => (await dialog(page).count()) === 0, 'closed')
  }
  assert.equal(state.moveCalls.length, 0, 'no POST from cancelling')
  assert.equal(await chip(page).isEnabled(), true, 'nothing locked')

  await toUnderContract(page, 'op-esc')
  await until(async () => (await optionLabels(page, 'deal_type')).length === 11, 'loaded')
  assert.deepEqual([await fieldValue(page, 'deal_type'), await fieldValue(page, 'dispo'), await fieldValue(page, 'tc')], ['', '', ''], 'opens empty again; no defaults set')
  await choose(page, 'deal_type', 'Cash')
  await fill(page, 'contract_price', '185000')
  await fill(page, 'projected_fee', '12500.50')
  await submitDialog(page)
  assert.equal(await fieldError(page, 'dispo'), 'Choose the Dispo.')
  assert.equal(await fieldError(page, 'tc'), 'Choose the TC.')
  await choose(page, 'dispo', 'Ben Both')
  await choose(page, 'tc', 'Ben Both')
  await fill(page, 'contract_sent_on', '2027-01-04')
  await submitDialog(page)
  await until(async () => state.moveCalls.length === 1, 'sent')
  assert.deepEqual(state.moveCalls[0].body.form, { gate: 'under_contract', deal_type: UC_TYPE('cash').id, contract_price: '185000', projected_fee: '12500.50', contract_sent_on: '2027-01-04', dispo: M_BEN.id, tc: M_BEN.id }, 'one member may hold both seats')
  assert.equal(state.moveCalls[0].body.stage, 'op-esc', 'the chosen Under Contract stage')
  await until(async () => (await leadVersion(page)) === '5', 'read again')
  assert.equal(await dealText(page, 'contract_price'), '$185,000')
  assert.equal(await dealText(page, 'contract_sent_on'), 'Jan 4, 2027')
  assert.equal(await page.locator('[data-deal-field="listed_at"]').count(), 0)
  await context.close()
})

test('D2.2c-4 Lead Detail: an Operations lead moved into Under Contract is an ordinary move (no form); D2.3b-1: a closed deal stays current', async () => {
  const opsLead = { ...leadAt(ref(OPS_CLOSED, 'closed', 'Closed'), ref('op-closed', 'closed', 'Closed'), 4), current_deal: openDeal({ status: 'closed' }) }
  const { context, page, state } = await pickerApp(async () => ({ status: 200, body: { ...leadAt(UC_REF, OP_UC, 5), current_deal: null } }), {
    moveForms: handoffForms(), onLead: async () => ({ status: 200, body: opsLead }),
  })
  assert.equal(await page.getByTestId('lead-deal').getAttribute('data-deal-id'), uid(900), 'the latest (closed) deal is the current deal')
  assert.equal(await dealText(page, 'status'), 'Closed')
  await toUnderContract(page)
  await until(async () => state.moveCalls.length === 1, 'sent at once')
  assert.deepEqual(state.moveCalls[0].body, { expected_version: 4, board: OPS_UC, stage: 'op-uc' }, 'no form, no request id')
  assert.equal(await dialog(page).count(), 0, 'no hand-off dialog')
  assert.equal(state.formCalls, 0)
  await context.close()
})

test('D2.2c-4 server answers: seat codes keep the dialog open and clear the member; seat_already_held stays open; deal_already_open closes and reports', async () => {
  let answers = []
  const { context, page, state } = await pickerApp(async (call, n) => answers[n - 1], { moveForms: handoffForms() })
  answers = [
    { status: 400, body: { detail: 'Some form fields are not valid.', code: 'move_form_invalid', fields: { tc: [{ code: 'seat_holder_ineligible' }] } } },
    { status: 409, body: { detail: 'A chosen seat already has a different holder.', code: 'seat_already_held', fields: { dispo: [{ code: 'seat_already_held' }] } } },
    { status: 409, body: { detail: 'This lead already has an open deal.', code: 'deal_already_open' } },
  ]
  await toUnderContract(page)
  await until(async () => (await optionLabels(page, 'deal_type')).length === 11, 'loaded')
  await choose(page, 'deal_type', 'Cash')
  await fill(page, 'contract_price', '185000')
  await fill(page, 'projected_fee', '12500')
  await submitDialog(page)
  await until(async () => state.moveCalls.length === 1, 'first')
  await until(async () => (await fieldShown(page, 'tc')) === 1 && (await dialog(page).locator('[data-field="tc"] [role="alert"]').count()) === 1, 'the TC error')
  assert.equal(await fieldError(page, 'tc'), 'That member no longer has the job role to be the TC. Choose another.')
  assert.equal(await fieldValue(page, 'tc'), '', 'the refused member is cleared')
  assert.deepEqual([await fieldValue(page, 'contract_price'), await fieldValue(page, 'projected_fee'), await fieldValue(page, 'dispo')], ['185000', '12500', M_ANA.id], 'the rest is kept')
  await until(async () => state.formCalls === 2, 'the members read again')
  const firstId = state.moveCalls[0].body.request_id

  await choose(page, 'tc', 'Cal TC')
  await submitDialog(page)
  await until(async () => state.moveCalls.length === 2, 'second')
  assert.notEqual(state.moveCalls[1].body.request_id, firstId, 'a corrected submission gets a new request id')
  await until(async () => (await dialog(page).locator('[data-field="dispo"] [role="alert"]').count()) === 1, 'the Dispo error')
  assert.equal(await fieldError(page, 'dispo'), 'This lead already has a different Dispo. Choose its current Dispo, or cancel.')
  assert.equal(await fieldValue(page, 'dispo'), M_ANA.id, 'still eligible: kept')

  await submitDialog(page)
  await until(async () => state.moveCalls.length === 3, 'third')
  await until(async () => (await dialog(page).count()) === 0, 'a refusal the form cannot fix closes it')
  await until(async () => /already has an open deal, so it was not handed off again\. The lead was refreshed\./.test(await toastText(page)), 'reported')
  assert.equal(state.moveCalls.length, 3, 'nothing resent automatically')
  await context.close()
})

test('D2.2c-4 an unanswered hand-off POST is settled by reading the lead, never resent', async () => {
  const { context, page, state, box } = await pickerApp(async () => { box.lead = handedOff().body; return 'drop' }, { moveForms: handoffForms() })
  await toUnderContract(page)
  await until(async () => (await optionLabels(page, 'deal_type')).length === 11, 'loaded')
  await choose(page, 'deal_type', 'Cash')
  await fill(page, 'contract_price', '1')
  await fill(page, 'projected_fee', '1')
  await submitDialog(page)
  await until(async () => /Moved to Under Contract \(confirmed after a connection problem\)/.test(await toastText(page)), 'confirmed by a read', 8000)
  await until(async () => (await leadVersion(page)) === '5', 'shown')
  assert.equal(state.moveCalls.length, 1, 'never resent')
  assert.ok(state.leadCalls.length >= 2, 'the lead was read to settle it')
  await context.close()
})

test('D2.2c-4 board: a Sales card dropped on the Under Contract hand-off column opens the form; the hand-off goes to the Operations board\'s first stage', async () => {
  const withGate = { ...VIEWS[ACTIVE], handoff: { ...VIEWS[ACTIVE].handoff, entry_gate: { key: 'under_contract', supported: true } } }
  const g = gate()
  const { context, page, state, errors } = await openApp({
    permissions: EDITOR, views: { ...VIEWS, [ACTIVE]: withGate }, moveForms: handoffForms(),
    onMove: async () => { await g.promise; return { status: 200, body: { ...leadDetail('L2', 1041, OP_UC, 4), board: UC_REF } } },
  })
  await signInTo(page, '/pipeline')
  await page.locator('[data-card-id="L2"]').waitFor()
  assert.deepEqual(await page.locator('[data-drop-target="true"]').evaluateAll((els) => els.map((e) => e.dataset.columnId)), ['st-new', 'st-disc', 'st-pre', 'handoff'], 'the hand-off accepts drops')
  assert.equal(await page.locator('[data-card-id="D1"]').getAttribute('aria-roledescription'), null, 'its cards are still not draggable')
  await pointerMove(page, 'L2', 'handoff')
  await dialog(page).waitFor()
  assert.equal(await dialog(page).getByRole('heading').first().innerText(), 'Move to Under Contract')
  assert.equal(state.moveCalls.length, 0)
  await until(async () => (await optionLabels(page, 'deal_type')).length === 11, 'loaded')
  await choose(page, 'deal_type', 'Wholetail')
  await fill(page, 'contract_price', '210000')
  await fill(page, 'projected_fee', '15000')
  await submitDialog(page)
  await until(async () => state.moveCalls.length === 1, 'sent')
  assert.deepEqual({ ...state.moveCalls[0].body, request_id: 'x' }, {
    expected_version: 3, board: OPS_UC, stage: 'op-uc', request_id: 'x',
    form: { gate: 'under_contract', deal_type: UC_TYPE('wholetail').id, contract_price: '210000', projected_fee: '15000', dispo: M_ANA.id, tc: M_CAL.id },
  }, 'the Operations board and its first stage; the defaults sent as chosen')
  await until(async () => (await colCount(page, 'handoff')) === '11', 'shown in the hand-off while it runs')
  assert.equal(await colCount(page, 'st-new'), '119')
  g.open()
  await until(async () => (await dialog(page).count()) === 0, 'closed')
  await until(async () => /Moved to Under Contract/.test(await toastText(page)), 'reported')
  assert.equal(state.moveCalls.length, 1)
  assert.deepEqual(errors, [])

  // Cancelling a hand-off drop changes nothing.
  await page.locator('[data-card-id="L1"]').waitFor()
  await pointerMove(page, 'L1', 'handoff')
  await dialog(page).waitFor()
  await page.keyboard.press('Escape')
  await until(async () => (await dialog(page).count()) === 0, 'closed')
  assert.equal(state.moveCalls.length, 1, 'no POST')
  await context.close()
})

test('D2.2c-4 board: an Operations stage move into Under Contract stays an ordinary drag (no form)', async () => {
  const opsView = { ...VIEWS[OPS_UC], columns: VIEWS[OPS_UC].columns.map((c) => (c.id === 'op-esc' ? { ...c, cards: [card('D3', 702, { board: UC_REF, stage: ref('op-esc', 'in_escrow', 'In Escrow') })] } : c)) }
  const { context, page, state } = await openApp({
    permissions: EDITOR, views: { ...VIEWS, [OPS_UC]: opsView }, moveForms: handoffForms(),
    onMove: async () => ({ status: 200, body: { ...leadDetail('D3', 702, OP_UC, 4), board: UC_REF } }),
  })
  await signInTo(page, `/transactions?board=${OPS_UC}`)
  await page.locator('[data-card-id="D3"]').waitFor()
  await pointerMove(page, 'D3', 'op-uc')
  await until(async () => state.moveCalls.length === 1, 'sent at once')
  assert.deepEqual(state.moveCalls[0].body, { expected_version: 3, board: OPS_UC, stage: 'op-uc' })
  assert.equal(await dialog(page).count(), 0)
  await context.close()
})

// --- D2.3b-2: the current Deal's Expenses and Profit on the API Lead Detail page ---------------------

const xp = (n, category, label, amount, over = {}) => ({
  id: uid(950 + n), category, category_label: label, amount, note: '', version: 1, created_at: '2027-01-01T10:00:00Z', updated_at: '2027-01-01T10:00:00Z', ...over,
})
const xDeal = (over = {}) => openDeal({
  deal_type: { id: UC_TYPE('cash').id, key: 'cash', label: 'Cash' }, contract_price: '185000.00', listed_at: null, contract_sent_on: '2027-01-04', listing_agreement_sent_on: null,
  buyer_price: '200000.00', revenue: '15000.00', version: 2, under_mao: null, under_contract_on: '2027-01-04', cancelled_at: null, closed_at: null,
  expenses: [], expenses_total: '0.00', profit: '15000.00', ...over,
})
const xLead = (deal, version = 5) => ({ ...leadAt(UC_REF, OP_UC, version), current_deal: deal })
const expensesBox = (page) => page.getByTestId('deal-expenses')
const expenseForm = (page) => page.getByTestId('expense-form')
const expenseRows = (page) => expensesBox(page).locator('[data-expense-id]').evaluateAll((els) => els.map((e) => [
  e.querySelector('[data-expense-field=category]')?.textContent ?? '', e.querySelector('[data-expense-field=note]')?.textContent ?? '', e.querySelector('[data-expense-field=amount]')?.textContent ?? '',
]))

/** The lead page with `deal`; `onExpense(call, n, box)` answers the expense writes (box.lead is what GET leads/{id}/ answers). */
async function expenseApp(deal, onExpense = async () => null, extra = {}) {
  const box = { lead: xLead(deal) }
  const app = await openApp({
    permissions: EDITOR, boards: PICKER_BOARDS, moveForms: PICKER_FORMS,
    onLead: async () => ({ status: 200, body: box.lead }),
    onExpense: async (call, n) => {
      const answer = await onExpense(call, n, box)
      if (answer && answer !== 'drop' && answer.status < 300) box.lead = answer.body
      return answer
    },
    ...extra,
  })
  await signInTo(app.page, '/leads/L1')
  await leadPage(app.page).waitFor()
  await expensesBox(app.page).waitFor()
  return { ...app, box }
}

test('D2.3b-2 Expenses: the server\'s expenses, total and Profit on the Deal card; "None yet"; Profit null is "—", negative is shown', async () => {
  const { context, page, state, errors } = await expenseApp(xDeal({
    expenses: [xp(1, 'rehab', 'Rehab', '2400.00', { note: 'Roof' }), xp(2, 'closing_costs', 'Closing costs', '3700.50')], expenses_total: '6100.50', profit: '8899.50',
  }))
  assert.equal(await expensesBox(page).locator('h3').innerText(), 'Expenses')
  assert.deepEqual(await expenseRows(page), [['Rehab', 'Roof', '$2,400'], ['Closing costs', '', '$3,700.50']])
  assert.equal(await page.getByTestId('expenses-total').innerText(), '$6,100.50')
  assert.equal(await dealText(page, 'profit'), '$8,899.50')
  assert.equal(state.calls.filter((c) => c.includes('/expenses/')).length, 0, 'no separate expenses read: Lead Detail carries them')
  await context.close()

  const empty = await expenseApp(xDeal({ revenue: null, profit: null }))
  assert.equal(await empty.page.getByTestId('expenses-empty').innerText(), 'None yet')
  assert.equal(await empty.page.getByTestId('expenses-total').innerText(), '$0')
  assert.equal(await dealText(empty.page, 'profit'), '—', 'no revenue: no Profit')
  await empty.context.close()

  const loss = await expenseApp(xDeal({ expenses: [xp(1, 'rehab', 'Rehab', '20000.00')], expenses_total: '20000.00', profit: '-5000.00' }))
  assert.equal(await dealText(loss.page, 'profit'), '-$5,000')
  assert.deepEqual(errors, [])
  await loss.context.close()
})

test('D2.3b-2 Add: categories in LEO order, Rehab first; POST once with category, amount and note only; the answer is the page (no second read)', async () => {
  const added = xDeal({ expenses: [xp(1, 'marketing', 'Marketing', '1250.50', { note: 'Mailers' })], expenses_total: '1250.50', profit: '13749.50' })
  const { context, page, state, errors } = await expenseApp(xDeal(), async () => ({ status: 201, body: xLead(added) }))
  await expensesBox(page).getByRole('button', { name: '+ Add' }).click()
  await expenseForm(page).waitFor()
  assert.deepEqual(await expenseForm(page).locator('select option').evaluateAll((els) => els.map((e) => e.textContent)),
    ['Rehab', 'Holding', 'Acquisition', 'Marketing', 'Dispo', 'Closing costs', 'Commission', 'Buyer credit', 'Seller credit', 'Other'])
  assert.equal(await expenseForm(page).locator('select').inputValue(), 'rehab', 'Rehab by default')
  assert.equal(await expenseForm(page).locator('input[type=date]').count(), 0, 'no date field')
  await expenseForm(page).locator('select').selectOption({ label: 'Marketing' })
  await expenseForm(page).getByLabel('Amount').fill('$1,250.5')
  await expenseForm(page).getByLabel('Note (optional)').fill('Mailers')
  const leadReads = state.leadCalls.length
  await expenseForm(page).getByRole('button', { name: 'Add expense' }).click()
  await until(async () => (await expenseRows(page)).length === 1, 'the answer shown')
  assert.equal(state.expenseCalls.length, 1)
  assert.deepEqual(state.expenseCalls[0], { method: 'POST', leadId: 'L1', dealId: uid(900), expenseId: null, search: '', body: { category: 'marketing', amount: '1250.50', note: 'Mailers' } })
  assert.deepEqual(await expenseRows(page), [['Marketing', 'Mailers', '$1,250.50']])
  assert.equal(await page.getByTestId('expenses-total').innerText(), '$1,250.50')
  assert.equal(await dealText(page, 'profit'), '$13,749.50', 'the server\'s Profit')
  assert.equal(await leadVersion(page), '5', 'an expense write changes neither the lead\'s nor the deal\'s version [CODE: backend]')
  assert.equal(state.leadCalls.length, leadReads, 'the write answer replaced the cached lead: no second read')
  assert.equal(await expenseForm(page).count(), 0, 'the form closed')
  assert.match(await toastText(page), /Expense added\./)
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.3b-2 Edit sends PATCH with the expense\'s expected_version and only what changed; Delete asks first and sends ?expected_version', async () => {
  const roof = xp(1, 'rehab', 'Rehab', '2400.00', { note: 'Roof', version: 3 })
  const edited = { ...roof, category: 'holding', category_label: 'Holding', amount: '2600.00', version: 4 }
  const { context, page, state, errors } = await expenseApp(xDeal({ expenses: [roof], expenses_total: '2400.00', profit: '12600.00' }), async (call) => {
    if (call.method === 'PATCH') return { status: 200, body: xLead(xDeal({ expenses: [edited], expenses_total: '2600.00', profit: '12400.00' })) }
    if (call.method === 'DELETE') return { status: 200, body: xLead(xDeal()) }
    return null
  })
  await expensesBox(page).getByRole('button', { name: 'Edit Rehab expense' }).click()
  assert.equal(await expenseForm(page).getByLabel('Amount').inputValue(), '2400')
  assert.equal(await expenseForm(page).getByLabel('Note (optional)').inputValue(), 'Roof')
  await expenseForm(page).locator('select').selectOption({ label: 'Holding' })
  await expenseForm(page).getByLabel('Amount').fill('2600')
  await expenseForm(page).getByRole('button', { name: 'Save' }).click()
  await until(async () => (await expenseRows(page))[0]?.[0] === 'Holding', 'the edit shown')
  assert.deepEqual(state.expenseCalls[0], { method: 'PATCH', leadId: 'L1', dealId: uid(900), expenseId: roof.id, search: '', body: { expected_version: 3, category: 'holding', amount: '2600.00' } })
  assert.equal(await dealText(page, 'profit'), '$12,400')

  await expensesBox(page).getByRole('button', { name: 'Delete Holding expense' }).click()
  const confirm = page.getByRole('dialog')
  await confirm.waitFor()
  assert.match(await confirm.innerText(), /Delete expense\?/)
  assert.equal(state.expenseCalls.length, 1, 'nothing sent before confirming')
  await confirm.getByRole('button', { name: 'Delete' }).click()
  await until(async () => (await page.getByTestId('expenses-empty').count()) === 1, 'deleted')
  assert.deepEqual(state.expenseCalls[1], { method: 'DELETE', leadId: 'L1', dealId: uid(900), expenseId: roof.id, search: '?expected_version=4', body: null })
  assert.equal(await dealText(page, 'profit'), '$15,000')
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.3b-2 an edit with nothing changed sends nothing; Cancel closes the form', async () => {
  const roof = xp(1, 'rehab', 'Rehab', '2400.00', { note: 'Roof', version: 3 })
  const { context, page, state } = await expenseApp(xDeal({ expenses: [roof], expenses_total: '2400.00' }))
  await expensesBox(page).getByRole('button', { name: 'Edit Rehab expense' }).click()
  await expenseForm(page).getByRole('button', { name: 'Save' }).click()
  await until(async () => (await expenseForm(page).count()) === 0, 'closed')
  await expensesBox(page).getByRole('button', { name: '+ Add' }).click()
  await expenseForm(page).getByRole('button', { name: 'Cancel' }).click()
  await until(async () => (await expenseForm(page).count()) === 0, 'cancelled')
  assert.equal(state.expenseCalls.length, 0)
  await context.close()
})

test('D2.3b-2 validation: a bad amount is caught before sending; a server 400 shows its field message and keeps the form', async () => {
  const { context, page, state } = await expenseApp(xDeal(), async () => ({ status: 400, body: { detail: 'Some fields are not valid.', code: 'invalid_request', fields: { amount: ['Ensure that there are no more than 12 digits before the decimal point.'] } } }))
  await expensesBox(page).getByRole('button', { name: '+ Add' }).click()
  await expenseForm(page).getByRole('button', { name: 'Add expense' }).click()
  assert.equal(await page.getByTestId('expense-amount-error').innerText(), 'Enter an amount.')
  await expenseForm(page).getByLabel('Amount').fill('12.345')
  await expenseForm(page).getByRole('button', { name: 'Add expense' }).click()
  await until(async () => (await page.getByTestId('expense-amount-error').innerText()) === 'Use at most two decimal places.', 'local message')
  assert.equal(state.expenseCalls.length, 0, 'nothing sent')
  await expenseForm(page).getByLabel('Amount').fill('50')
  await expenseForm(page).getByRole('button', { name: 'Add expense' }).click()
  await until(async () => /no more than 12 digits/.test(await page.getByTestId('expense-amount-error').innerText()), 'the server field message')
  assert.equal(state.expenseCalls.length, 1)
  assert.equal(await expenseForm(page).count(), 1, 'the form stays open')
  await context.close()
})

test('D2.3b-2 conflicts: expense_version_conflict and deal_not_current are reported and the lead is read again; a permission refusal is reported', async () => {
  const roof = xp(1, 'rehab', 'Rehab', '2400.00', { version: 3 })
  const newer = { ...roof, amount: '2500.00', version: 4 }
  const answers = [
    { status: 409, body: { detail: 'This expense was changed by someone else.', code: 'expense_version_conflict', current_version: 4 } },
    { status: 409, body: { detail: 'This is not the lead\'s current deal.', code: 'deal_not_current' } },
    { status: 403, body: { detail: 'You do not have permission to perform this action.', code: 'not_authorized' } },
  ]
  const { context, page, state, box } = await expenseApp(xDeal({ expenses: [roof], expenses_total: '2400.00' }), async (call, n, b) => {
    if (n === 1) b.lead = xLead(xDeal({ expenses: [newer], expenses_total: '2500.00' }))
    return answers[n - 1]
  })
  await expensesBox(page).getByRole('button', { name: 'Edit Rehab expense' }).click()
  await expenseForm(page).getByLabel('Amount').fill('2450')
  const reads = state.leadCalls.length
  await expenseForm(page).getByRole('button', { name: 'Save' }).click()
  await until(async () => /changed by someone else/.test(await page.getByTestId('expense-error').innerText()), 'reported')
  await until(async () => (await expenseRows(page))[0]?.[2] === '$2,500', 'the lead read again')
  assert.ok(state.leadCalls.length > reads)
  assert.equal(box.lead.current_deal.expenses[0].version, 4)

  await expensesBox(page).getByRole('button', { name: '+ Add' }).click()
  await expenseForm(page).getByLabel('Amount').fill('10')
  await expenseForm(page).getByRole('button', { name: 'Add expense' }).click()
  await until(async () => /no longer the lead’s current deal/.test(await page.getByTestId('expense-error').innerText()), 'deal_not_current reported')
  assert.equal(await expenseForm(page).count(), 0, 'the form closed: the deal changed')

  await expensesBox(page).getByRole('button', { name: 'Delete Rehab expense' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await until(async () => /don’t have permission/.test(await page.getByTestId('expense-error').innerText()), '403 reported')
  assert.equal(state.expenseCalls.length, 3)
  assert.deepEqual(state.expenseCalls.map((c) => c.method), ['PATCH', 'POST', 'DELETE'], 'each sent once, nothing retried')
  await context.close()
})

test('D2.3b-2 helpers: Commission and Closing costs take an optional percent of the buyer price; Closing costs suggests 2% of the contract price; the percent is never sent', async () => {
  const { context, page, state } = await expenseApp(xDeal(), async () => ({ status: 201, body: xLead(xDeal()) }))
  await expensesBox(page).getByRole('button', { name: '+ Add' }).click()
  assert.equal(await page.getByTestId('expense-percent-helper').count(), 0, 'Rehab: no helper')
  await expenseForm(page).locator('select').selectOption({ label: 'Commission' })
  assert.equal(await page.getByTestId('expense-closing-suggestion').count(), 0, 'Commission has no default')
  assert.equal(await expenseForm(page).getByLabel('Amount').inputValue(), '', 'no amount filled in')
  await expenseForm(page).getByLabel('Percent of buyer price (optional)').fill('2.5')
  assert.equal(await expenseForm(page).getByLabel('Amount').inputValue(), '5000', '2.5% of $200,000')
  assert.match(await page.getByTestId('expense-percent-amount').innerText(), /2\.5% of \$200,000 = \$5,000/)
  await expenseForm(page).getByLabel('Amount').fill('4800')
  assert.equal(await expenseForm(page).getByLabel('Amount').inputValue(), '4800', 'a typed amount is kept')

  await expenseForm(page).locator('select').selectOption({ label: 'Closing costs' })
  assert.match(await page.getByTestId('expense-closing-suggestion').innerText(), /Suggested: \$3,700 \(2% of the contract price\)/)
  assert.equal(await expenseForm(page).getByLabel('Amount').inputValue(), '4800', 'switching category keeps the amount')
  await page.getByTestId('expense-closing-suggestion').getByRole('button', { name: 'Use' }).click()
  assert.equal(await expenseForm(page).getByLabel('Amount').inputValue(), '3700')
  await expenseForm(page).getByRole('button', { name: 'Add expense' }).click()
  await until(async () => state.expenseCalls.length === 1, 'sent')
  assert.deepEqual(state.expenseCalls[0].body, { category: 'closing_costs', amount: '3700.00', note: '' }, 'no percentage sent')
  await context.close()

  const bare = await expenseApp(xDeal({ buyer_price: null, contract_price: null }))
  await expensesBox(bare.page).getByRole('button', { name: '+ Add' }).click()
  await expenseForm(bare.page).locator('select').selectOption({ label: 'Closing costs' })
  assert.equal(await expenseForm(bare.page).getByLabel('Percent of buyer price (optional)').isDisabled(), true, 'no buyer price: no percent')
  assert.match(await expenseForm(bare.page).innerText(), /No contract price on this deal/)
  await bare.context.close()
})

test('D2.3b-2 cancelled and closed deals can still be edited; a member without leads.edit sees the figures read-only', async () => {
  for (const status of ['cancelled', 'closed']) {
    const deal = xDeal({ status, expenses: [xp(1, 'rehab', 'Rehab', '100.00')], expenses_total: '100.00', ...(status === 'cancelled' ? { cancelled_at: '2027-01-10T10:00:00Z' } : { closed_at: '2027-01-10T10:00:00Z' }) })
    const { context, page, state } = await expenseApp(deal, async () => ({ status: 201, body: xLead(deal) }))
    assert.equal(await dealText(page, 'status'), status === 'cancelled' ? 'Cancelled' : 'Closed')
    assert.equal(await expensesBox(page).getByRole('button', { name: 'Edit Rehab expense' }).isEnabled(), true)
    await expensesBox(page).getByRole('button', { name: '+ Add' }).click()
    await expenseForm(page).getByLabel('Amount').fill('5')
    await expenseForm(page).getByRole('button', { name: 'Add expense' }).click()
    await until(async () => state.expenseCalls.length === 1, `${status}: sent`)
    await context.close()
  }
  const viewer = await expenseApp(xDeal({ expenses: [xp(1, 'rehab', 'Rehab', '100.00')], expenses_total: '100.00' }), undefined, { permissions: VIEW_ONLY })
  assert.deepEqual(await expenseRows(viewer.page), [['Rehab', '', '$100']])
  assert.equal(await expensesBox(viewer.page).getByRole('button').count(), 0, 'no Add, Edit or Delete')
  await viewer.context.close()
})

// --- D2.3b-1: Acquisitions and Dispositions editing on the API Lead Detail page ----------------------

const FIGURES = { asking_price: '175000.00', last_offer: '140000.00', arv: '250000.00', cash_mao: '160000.00', rehab_estimate: '30000.00', novation_mao: null, list_price: null, offer_pct: '64.000' }
const eLead = (deal, version = 5, over = {}) => ({ ...xLead(deal, version), ...FIGURES, ...over })
const acq = (page) => page.getByTestId('deal-acquisitions')
const acqForm = (page) => page.getByTestId('acquisitions-form')
const dispo = (page) => page.getByTestId('deal-dispositions')
const dispoForm = (page) => page.getByTestId('dispositions-form')
const acqRows = (page) => acq(page).locator('dt').evaluateAll((els) => els.map((e) => [e.textContent, e.nextElementSibling?.textContent ?? '']))
const acqInput = (page, label) => acqForm(page).getByLabel(label)

/** The lead page with `lead`; `onDealEdit(call, n, box)` answers the two edit endpoints (a 2xx answer becomes the lead). */
async function dealApp(lead, onDealEdit = async () => null, extra = {}) {
  const box = { lead }
  const app = await openApp({
    permissions: EDITOR, boards: PICKER_BOARDS, moveForms: handoffForms(),
    onLead: async () => ({ status: 200, body: box.lead }),
    onDealEdit: async (call, n) => {
      const answer = await onDealEdit(call, n, box)
      if (answer && answer.status < 300) box.lead = answer.body
      return answer
    },
    ...extra,
  })
  await signInTo(app.page, '/leads/L1')
  await leadPage(app.page).waitFor()
  await acq(app.page).waitFor()
  return { ...app, box }
}

test('D2.3b-1 display: Acquisitions lists the 12 fields in LEO order with the server\'s Under MAO; Dispositions shows Buyer price and Revenue', async () => {
  const { context, page, errors } = await dealApp(eLead(xDeal({ under_mao: '-25000.00', buyer_price: '200000.00', revenue: null })))
  assert.deepEqual(await acqRows(page), [
    ['Under contract price', '$185,000'], ['Projected fee', '$12,500'], ['Asking price', '$175,000'], ['Last offer', '$140,000'], ['Deal type', 'Cash'],
    ['ARV', '$250,000'], ['Cash MAO', '$160,000'], ['Rehab costs', '$30,000'], ['Novation MAO', '—'], ['Offer %', '64%'], ['List price', '—'],
    ['Under contract date', 'Jan 4, 2027'], ['Under MAO', '-$25,000'],
  ])
  assert.equal(await dealText(page, 'buyer_price'), '$200,000')
  assert.equal(await dealText(page, 'revenue'), '—')
  assert.equal(await dealText(page, 'scheduled_closing_date'), 'Feb 15, 2027', 'the summary keeps the scheduled closing date')
  assert.equal(await page.locator('[data-testid=lead-deal] [data-deal-field="contract_price"]').count(), 1, 'the price is shown once')
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.3b-1 Acquisitions: Save sends PATCH acquisitions/ once with the lead version, the Deal version for Deal fields, and only what changed; the answer is shown', async () => {
  const saved = eLead(xDeal({ under_contract_on: '2027-01-09', version: 3, under_mao: '-15000.00' }), 6, { arv: '260000.00', offer_pct: '62.500', cash_mao: '170000.00' })
  const { context, page, state, errors } = await dealApp(eLead(xDeal()), async () => ({ status: 200, body: saved }))
  await acq(page).getByRole('button', { name: 'Edit acquisitions' }).click()
  await acqForm(page).waitFor()
  assert.equal(await acqInput(page, 'Offer %').inputValue(), '64')
  assert.equal(await acqInput(page, 'Under contract date').inputValue(), '2027-01-04')
  await acqInput(page, 'ARV').fill('260,000')
  await acqInput(page, 'Cash MAO').fill('170000')
  await acqInput(page, 'Offer %').fill('62.5')
  await acqInput(page, 'Under contract date').fill('2027-01-09')
  const reads = state.leadCalls.length
  await acqForm(page).getByRole('button', { name: 'Save' }).click()
  await until(async () => (await acqForm(page).count()) === 0, 'closed')
  assert.deepEqual(state.dealEditCalls, [{ kind: 'acquisitions', leadId: 'L1', dealId: null, body: {
    expected_version: 5, arv: '260000.00', cash_mao: '170000.00', offer_pct: '62.500', under_contract_on: '2027-01-09', deal_expected_version: 2,
  } }], 'no other field, no calculated value, no scheduled closing date')
  const rows = Object.fromEntries(await acqRows(page))
  assert.equal(rows['ARV'], '$260,000')
  assert.equal(rows['Offer %'], '62.5%')
  assert.equal(rows['Under MAO'], '-$15,000', 'the server\'s new Under MAO')
  assert.equal(await leadVersion(page), '6')
  assert.equal(state.leadCalls.length, reads, 'the answer replaced the cached lead: no second read')
  assert.match(await toastText(page), /Saved\./)
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.3b-1 Acquisitions: Cancel discards and sends nothing; a Save with nothing changed sends nothing; a lead-only change carries no Deal version', async () => {
  const { context, page, state } = await dealApp(eLead(xDeal()), async () => ({ status: 200, body: eLead(xDeal(), 6, { last_offer: '150000.00' }) }))
  await acq(page).getByRole('button', { name: 'Edit acquisitions' }).click()
  await acqInput(page, 'ARV').fill('1')
  await acqForm(page).getByRole('button', { name: 'Cancel' }).click()
  assert.equal(Object.fromEntries(await acqRows(page))['ARV'], '$250,000')
  await acq(page).getByRole('button', { name: 'Edit acquisitions' }).click()
  await acqForm(page).getByRole('button', { name: 'Save' }).click()
  await until(async () => (await acqForm(page).count()) === 0, 'closed')
  assert.equal(state.dealEditCalls.length, 0)
  await acq(page).getByRole('button', { name: 'Edit acquisitions' }).click()
  await acqInput(page, 'Last offer').fill('150000')
  await acqForm(page).getByRole('button', { name: 'Save' }).click()
  await until(async () => state.dealEditCalls.length === 1, 'sent')
  assert.deepEqual(state.dealEditCalls[0].body, { expected_version: 5, last_offer: '150000.00' })
  await context.close()
})

test('D2.3b-1 Acquisitions: the deal type lists the company\'s types; changing to Retail Listing sends the type only (the server moves the price)', async () => {
  const listed = eLead(xDeal({ deal_type: { id: UC_TYPE('retail_listing').id, key: 'retail_listing', label: 'Retail Listing' }, contract_price: null, listed_at: '185000.00', version: 3, under_mao: null }), 6)
  const { context, page, state } = await dealApp(eLead(xDeal()), async () => ({ status: 200, body: listed }))
  await acq(page).getByRole('button', { name: 'Edit acquisitions' }).click()
  const select = acqForm(page).locator('select')
  await until(async () => (await select.locator('option').count()) === 10, 'types loaded')
  assert.deepEqual(await select.locator('option').evaluateAll((els) => els.map((e) => e.textContent)), UC_TYPES.map((t) => t.label))
  assert.equal(await select.inputValue(), UC_TYPE('cash').id)
  await select.selectOption({ label: 'Retail Listing' })
  await acqForm(page).getByRole('button', { name: 'Save' }).click()
  await until(async () => state.dealEditCalls.length === 1, 'sent')
  assert.deepEqual(state.dealEditCalls[0].body, { expected_version: 5, deal_type: UC_TYPE('retail_listing').id, deal_expected_version: 2 })
  await until(async () => (await dealText(page, 'deal_type')) === 'Retail Listing', 'shown')
  assert.equal(await dealText(page, 'listed_at'), '$185,000', 'the moved price, from the answer')
  assert.equal(await dealText(page, 'under_mao'), '—', 'no contract price: no Under MAO')
  await context.close()
})

test('D2.3b-1 Dispositions: PATCH deals/{id}/ with the Deal version and the changed figures; Profit is the server\'s, never calculated here', async () => {
  const saved = eLead(xDeal({ buyer_price: '210000.00', revenue: '18000.00', version: 3, profit: '999.00' }), 5)
  const { context, page, state, errors } = await dealApp(eLead(xDeal({ buyer_price: '200000.00' })), async () => ({ status: 200, body: saved }))
  await dispo(page).getByRole('button', { name: 'Edit dispositions' }).click()
  await dispoForm(page).getByLabel('Buyer price').fill('210000')
  await dispoForm(page).getByLabel('Revenue').fill('18000')
  await dispoForm(page).getByRole('button', { name: 'Save' }).click()
  await until(async () => (await dispoForm(page).count()) === 0, 'closed')
  assert.deepEqual(state.dealEditCalls, [{ kind: 'deal', leadId: 'L1', dealId: uid(900), body: { expected_version: 2, buyer_price: '210000.00', revenue: '18000.00' } }])
  assert.equal(await dealText(page, 'revenue'), '$18,000')
  assert.equal(await dealText(page, 'profit'), '$999', 'shown exactly as the server sent it')
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.3b-1 one section at a time; local validation stops a bad value; a server field error stays on the form', async () => {
  const { context, page, state } = await dealApp(eLead(xDeal()), async () => ({ status: 400, body: { detail: 'Some deal fields cannot be saved.', code: 'deal_edit_invalid', fields: { contract_price: [{ code: 'not_allowed' }] } } }))
  await acq(page).getByRole('button', { name: 'Edit acquisitions' }).click()
  assert.equal(await dispo(page).getByRole('button', { name: 'Edit dispositions' }).isDisabled(), true, 'Dispositions waits')
  await acqInput(page, 'ARV').fill('lots')
  await acqInput(page, 'Offer %').fill('1.2345')
  await acqForm(page).getByRole('button', { name: 'Save' }).click()
  assert.equal(await acqForm(page).locator('[data-error-for="arv"]').innerText(), 'Enter the amount as a number, like 1250 or 1250.50.')
  assert.equal(await acqForm(page).locator('[data-error-for="offer_pct"]').innerText(), 'Use at most three decimal places.')
  assert.equal(state.dealEditCalls.length, 0, 'nothing sent')
  await acqInput(page, 'ARV').fill('250000')
  await acqInput(page, 'Offer %').fill('64')
  await acqInput(page, 'Under contract price').fill('150000')
  await acqForm(page).getByRole('button', { name: 'Save' }).click()
  await until(async () => (await acqForm(page).locator('[data-error-for="price"]').count()) === 1, 'server field error')
  assert.equal(await acqForm(page).locator('[data-error-for="price"]').innerText(), 'This field doesn’t apply to the chosen deal type.')
  assert.equal(await acqForm(page).count(), 1, 'the form stays open')
  await context.close()
})

test('D2.3b-1 conflicts: a stale lead (Acquisitions) or Deal (Dispositions) version is reported and the lead read again; a refusal is reported', async () => {
  const answers = [
    { status: 409, body: { detail: 'The lead was changed by someone else.', code: 'version_conflict', current_version: 6 } },
    { status: 409, body: { detail: 'The deal was changed by someone else.', code: 'deal_version_conflict', current_version: 3 } },
    { status: 403, body: { detail: 'You do not have permission to perform this action.', code: 'not_authorized' } },
  ]
  const { context, page, state } = await dealApp(eLead(xDeal()), async (call, n, b) => {
    if (n === 1) b.lead = eLead(xDeal({ version: 3 }), 6, { arv: '255000.00' })
    return answers[n - 1]
  })
  await acq(page).getByRole('button', { name: 'Edit acquisitions' }).click()
  await acqInput(page, 'ARV').fill('260000')
  const reads = state.leadCalls.length
  await acqForm(page).getByRole('button', { name: 'Save' }).click()
  await until(async () => /lead was changed by someone else/.test(await page.getByTestId('acquisitions-error').innerText().catch(() => '')), 'reported')
  await until(async () => Object.fromEntries(await acqRows(page))['ARV'] === '$255,000', 'read again')
  assert.ok(state.leadCalls.length > reads)

  await dispo(page).getByRole('button', { name: 'Edit dispositions' }).click()
  await dispoForm(page).getByLabel('Revenue').fill('1')
  await dispoForm(page).getByRole('button', { name: 'Save' }).click()
  await until(async () => /deal was changed by someone else/.test(await page.getByTestId('dispositions-error').innerText().catch(() => '')), 'deal conflict reported')
  assert.equal(state.dealEditCalls[1].body.expected_version, 3, 'the Deal version as last read')

  await dispo(page).getByRole('button', { name: 'Edit dispositions' }).click()
  await dispoForm(page).getByLabel('Revenue').fill('2')
  await dispoForm(page).getByRole('button', { name: 'Save' }).click()
  await until(async () => /don’t have permission/.test(await page.getByTestId('dispositions-error').innerText().catch(() => '')), '403 reported')
  assert.equal(state.dealEditCalls.length, 3, 'each sent once')
  await context.close()
})

test('D2.3b-1 cancelled and closed deals stay editable (the type too); a member without leads.edit sees the figures read-only; Expenses still work', async () => {
  for (const status of ['cancelled', 'closed']) {
    const d = xDeal({ status, ...(status === 'cancelled' ? { cancelled_at: '2027-01-10T10:00:00Z' } : { closed_at: '2027-01-10T10:00:00Z' }) })
    const { context, page, state } = await dealApp(eLead(d), async () => ({ status: 200, body: eLead({ ...d, version: 3 }) }))
    await acq(page).getByRole('button', { name: 'Edit acquisitions' }).click()
    const select = acqForm(page).locator('select')
    await until(async () => (await select.locator('option').count()) === 10, 'types')
    await select.selectOption({ label: 'Novation' })
    await acqForm(page).getByRole('button', { name: 'Save' }).click()
    await until(async () => state.dealEditCalls.length === 1, `${status}: sent`)
    assert.deepEqual(state.dealEditCalls[0].body, { expected_version: 5, deal_type: UC_TYPE('novation').id, deal_expected_version: 2 })
    await context.close()
  }
  const viewer = await dealApp(eLead(xDeal()), undefined, { permissions: VIEW_ONLY })
  assert.equal(await acq(viewer.page).getByRole('button').count(), 0)
  assert.equal(await dispo(viewer.page).getByRole('button').count(), 0)
  assert.equal(Object.fromEntries(await acqRows(viewer.page))['Offer %'], '64%')
  await viewer.context.close()

  const added = eLead(xDeal({ expenses: [xp(1, 'rehab', 'Rehab', '500.00')], expenses_total: '500.00' }), 5)
  const both = await dealApp(eLead(xDeal()), undefined, { onExpense: async () => ({ status: 201, body: added }) })
  await expensesBox(both.page).getByRole('button', { name: '+ Add' }).click()
  await expenseForm(both.page).getByLabel('Amount').fill('500')
  await expenseForm(both.page).getByRole('button', { name: 'Add expense' }).click()
  await until(async () => (await expenseRows(both.page)).length === 1, 'expense added beside the editing sections')
  assert.equal(both.state.dealEditCalls.length, 0)
  await both.context.close()
})

// --- D2.4a-1: Team notes (Tools → Team) on the API Lead Detail page ----------------------------------

const N_AUTHOR = { membership_id: 'm-1', name: 'Ava Test' }
const N_OTHER = { membership_id: 'm-2', name: 'Ben Other' }
const mkNote = (id, created, over = {}) => ({ id, body: `Note ${id}`, pinned: false, author: N_AUTHOR, created_at: created, updated_at: created, ...over })

/**
 * A small notes backend: pinned first then newest (as the real one), `pageSize` per page with
 * absolute `next` links, DRF's code-less 404 past the end; writes follow the real permission rules
 * for `me` / `admin` (the text and delete need the author or an Admin).
 */
function notesBackend(initial, { pageSize = 25, me = 'm-1', admin = true, nextOrigin = API } = {}) {
  const store = { notes: initial.map((n) => ({ ...n })), seq: 0 }
  const ordered = () => [...store.notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id))
  store.handler = async (call) => {
    const path = `/api/v1/companies/${CID}/leads/${call.leadId}/notes/`
    if (call.method === 'GET') {
      const n = Number(call.search.get('page') ?? '1')
      const all = ordered()
      const start = (n - 1) * pageSize
      if (n > 1 && start >= all.length) return { status: 404, body: { detail: 'Invalid page.' } }
      const next = start + pageSize < all.length ? `${nextOrigin}${path}?page=${n + 1}` : null
      return { status: 200, body: { count: all.length, next, previous: null, results: all.slice(start, start + pageSize) } }
    }
    if (call.method === 'POST') {
      store.seq += 1
      const created = `2026-12-31T1${store.seq}:00:00Z`
      const note = mkNote(`new-${store.seq}`, created, { body: call.body.body, pinned: call.body.pinned ?? false, author: { membership_id: me, name: 'Ava Test' } })
      store.notes.push(note)
      return { status: 201, body: note }
    }
    const note = store.notes.find((x) => x.id === call.noteId)
    if (!note) return { status: 404, body: { detail: 'No such note.', code: 'note_not_found' } }
    const mayRewrite = admin || (note.author && note.author.membership_id === me)
    if (call.method === 'PATCH') {
      if ('body' in call.body && !mayRewrite) return { status: 403, body: { detail: 'Only the note\'s author or an Admin can change its text.', code: 'not_note_author' } }
      Object.assign(note, call.body, { updated_at: '2026-12-31T23:00:00Z' })
      return { status: 200, body: note }
    }
    if (!mayRewrite) return { status: 403, body: { detail: 'Only the note\'s author or an Admin can delete it.', code: 'not_note_author' } }
    store.notes = store.notes.filter((x) => x.id !== note.id)
    return { status: 204 }
  }
  return store
}

/** The lead page with `backend` answering notes (none: the default empty page). */
async function notesApp(backend, extra = {}) {
  const lead = eLead(xDeal())
  const app = await openApp({
    permissions: EDITOR, boards: PICKER_BOARDS, moveForms: handoffForms(), onLead: async () => ({ status: 200, body: lead }),
    ...(backend ? { onNotes: backend.handler } : {}), ...extra,
  })
  await signInTo(app.page, '/leads/L1')
  await leadPage(app.page).waitFor()
  await app.page.getByTestId('lead-notes').waitFor()
  return app
}
const notesBox = (page) => page.getByTestId('lead-notes')
const noteEl = (page, id) => notesBox(page).locator(`[data-note-id="${id}"]`)
const listIds = (page, testId) => notesBox(page).getByTestId(testId).locator('[data-note-id]').evaluateAll((els) => els.map((e) => e.dataset.noteId)).catch(() => [])
const composer = (page) => notesBox(page).getByTestId('note-composer')
const noteGets = (state) => state.noteCalls.filter((c) => c.method === 'GET')

test('D2.4a-1 Team notes: Tools → Team; empty state; populated: pinned strip only, newest first, author / System, time, line breaks', async () => {
  const empty = await notesApp(null)
  assert.equal(await empty.page.getByRole('tab', { name: 'Team' }).getAttribute('aria-selected'), 'true')
  await until(async () => (await notesBox(empty.page).getByTestId('notes-empty').count()) === 1, 'empty')
  assert.equal(await notesBox(empty.page).getByTestId('notes-empty').innerText(), 'No notes yet.')
  assert.deepEqual(empty.state.unexpected, [])
  await empty.context.close()

  const backend = notesBackend([
    mkNote('old', '2026-12-01T10:00:00Z'),
    mkNote('pin-old', '2026-12-02T10:00:00Z', { pinned: true }),
    mkNote('new', '2026-12-20T15:30:00Z', { body: 'Seller wants 30 days.\nCall Tuesday.', author: N_OTHER }),
    mkNote('sys', '2026-12-10T08:00:00Z', { author: null, body: 'Imported from the list.' }),
    mkNote('pin-new', '2026-12-25T10:00:00Z', { pinned: true }),
  ])
  const { context, page, state, errors } = await notesApp(backend)
  await until(async () => (await listIds(page, 'notes-list')).length === 3, 'list')
  assert.deepEqual(await listIds(page, 'pinned-notes'), ['pin-new', 'pin-old'], 'pinned strip, newest first')
  assert.deepEqual(await listIds(page, 'notes-list'), ['new', 'sys', 'old'], 'the list, newest first, no pinned note repeated')
  assert.equal(await noteEl(page, 'new').getByTestId('note-author').innerText(), 'Ben Other')
  assert.match(await noteEl(page, 'new').getByTestId('note-time').innerText(), /Dec 20, 2026, \d{1,2}:\d{2} (AM|PM)/)
  assert.equal(await noteEl(page, 'sys').getByTestId('note-author').innerText(), 'System')
  assert.equal(await noteEl(page, 'new').getByTestId('note-body').innerText(), 'Seller wants 30 days.\nCall Tuesday.')
  assert.equal(await notesBox(page).getByText(/edited/i).count(), 0, 'no edited marker')
  assert.deepEqual(noteGets(state).map((c) => c.search.toString()), [''], 'one read, first page')
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.4a-1 add: a blank note cannot be sent; Add note posts the trimmed text once, re-reads the notes, never the lead', async () => {
  const backend = notesBackend([mkNote('a', '2026-12-01T10:00:00Z')])
  const { context, page, state, errors } = await notesApp(backend)
  await noteEl(page, 'a').waitFor()
  const addButton = composer(page).getByRole('button', { name: 'Add note' })
  assert.equal(await addButton.isDisabled(), true)
  await composer(page).getByLabel('New note').fill('   ')
  assert.equal(await addButton.isDisabled(), true, 'whitespace only')
  const leadReads = state.leadCalls.length
  const version = await leadVersion(page)
  await composer(page).getByLabel('New note').fill('  Offer sent at 150k \n')
  await addButton.click()
  await until(async () => (await noteEl(page, 'new-1').count()) === 1, 'added note shown')
  assert.deepEqual(state.noteCalls.filter((c) => c.method === 'POST').map((c) => c.body), [{ body: 'Offer sent at 150k' }])
  assert.equal(noteGets(state).length, 2, 'read again after the write')
  assert.equal(await composer(page).getByLabel('New note').inputValue(), '', 'the composer is cleared after success')
  assert.match(await toastText(page), /Note added\./)
  assert.equal(state.leadCalls.length, leadReads, 'the lead detail is not read again')
  assert.equal(await leadVersion(page), version, 'nor its version changed')
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.4a-1 edit: one editor at a time; unchanged text sends nothing; Save sends PATCH {body}; Cancel discards', async () => {
  const backend = notesBackend([mkNote('a', '2026-12-02T10:00:00Z'), mkNote('b', '2026-12-01T10:00:00Z')])
  const { context, page, state } = await notesApp(backend)
  await noteEl(page, 'a').waitFor()
  await noteEl(page, 'a').getByRole('button', { name: 'Edit' }).click()
  assert.equal(await noteEl(page, 'b').getByRole('button', { name: 'Edit' }).isDisabled(), true, 'one editor at a time')
  await noteEl(page, 'a').getByRole('button', { name: 'Save' }).click()
  await until(async () => (await noteEl(page, 'a').getByTestId('note-editor').count()) === 0, 'closed')
  assert.equal(state.noteCalls.filter((c) => c.method === 'PATCH').length, 0, 'unchanged: nothing sent')
  await noteEl(page, 'a').getByRole('button', { name: 'Edit' }).click()
  await noteEl(page, 'a').getByLabel('Note text').fill('Discarded')
  await noteEl(page, 'a').getByRole('button', { name: 'Cancel' }).click()
  assert.equal(await noteEl(page, 'a').getByTestId('note-body').innerText(), 'Note a')
  await noteEl(page, 'a').getByRole('button', { name: 'Edit' }).click()
  await noteEl(page, 'a').getByLabel('Note text').fill('')
  await noteEl(page, 'a').getByRole('button', { name: 'Save' }).click()
  assert.equal(await noteEl(page, 'a').locator('[data-error-for="note-edit"]').innerText(), 'Write a note first.')
  await noteEl(page, 'a').getByLabel('Note text').fill(' Seller countered at 160k ')
  await noteEl(page, 'a').getByRole('button', { name: 'Save' }).click()
  await until(async () => (await noteEl(page, 'a').getByTestId('note-body').innerText().catch(() => '')) === 'Seller countered at 160k', 'saved text shown')
  assert.deepEqual(state.noteCalls.filter((c) => c.method === 'PATCH').map((c) => [c.noteId, c.body]), [['a', { body: 'Seller countered at 160k' }]])
  await context.close()
})

test('D2.4a-1 pin / unpin: PATCH {pinned}; the note moves to the strip and back, never shown twice', async () => {
  const backend = notesBackend([mkNote('a', '2026-12-02T10:00:00Z'), mkNote('b', '2026-12-01T10:00:00Z')])
  const { context, page, state } = await notesApp(backend)
  await noteEl(page, 'b').waitFor()
  await noteEl(page, 'b').getByRole('button', { name: 'Pin' }).click()
  await until(async () => (await listIds(page, 'pinned-notes')).join() === 'b', 'pinned')
  assert.deepEqual(await listIds(page, 'notes-list'), ['a'])
  assert.equal(await notesBox(page).locator('[data-note-id="b"]').count(), 1, 'shown once')
  await noteEl(page, 'b').getByRole('button', { name: 'Unpin' }).click()
  await until(async () => (await notesBox(page).getByTestId('pinned-notes').count()) === 0, 'strip gone')
  assert.deepEqual(await listIds(page, 'notes-list'), ['a', 'b'])
  assert.deepEqual(state.noteCalls.filter((c) => c.method === 'PATCH').map((c) => c.body), [{ pinned: true }, { pinned: false }])
  await context.close()
})

test('D2.4a-1 delete: Cancel in the confirmation sends nothing; Delete sends DELETE once and the note goes', async () => {
  const backend = notesBackend([mkNote('a', '2026-12-02T10:00:00Z'), mkNote('b', '2026-12-01T10:00:00Z')])
  const { context, page, state, errors } = await notesApp(backend)
  await noteEl(page, 'a').waitFor()
  await noteEl(page, 'a').getByRole('button', { name: 'Delete' }).click()
  const dialog = page.getByRole('dialog')
  assert.match(await dialog.innerText(), /Delete note\?/)
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await until(async () => (await page.getByRole('dialog').count()) === 0, 'dialog closed')
  assert.equal(state.noteCalls.filter((c) => c.method === 'DELETE').length, 0, 'cancelled: no request')
  await noteEl(page, 'a').getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await until(async () => (await noteEl(page, 'a').count()) === 0, 'removed')
  assert.deepEqual(state.noteCalls.filter((c) => c.method === 'DELETE').map((c) => c.noteId), ['a'])
  assert.match(await toastText(page), /Note deleted\./)
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.4a-1 permissions: read only sees notes without controls; a member edits / deletes only their own; an Admin any; the server\'s refusal is shown', async () => {
  const seed = () => [mkNote('mine', '2026-12-03T10:00:00Z'), mkNote('theirs', '2026-12-02T10:00:00Z', { author: N_OTHER }), mkNote('sys', '2026-12-01T10:00:00Z', { author: null })]
  const reader = await notesApp(notesBackend(seed()), { permissions: VIEW_ONLY, membership: { id: 'm-1', access_level: 'user', joined_at: null } })
  await noteEl(reader.page, 'mine').waitFor()
  assert.equal(await composer(reader.page).count(), 0, 'no composer')
  assert.equal(await notesBox(reader.page).getByRole('button').count(), 0, 'no Pin, Edit or Delete')
  await reader.context.close()

  const member = await notesApp(notesBackend(seed(), { admin: false }), { membership: { id: 'm-1', access_level: 'user', joined_at: null } })
  await noteEl(member.page, 'mine').waitFor()
  const buttons = async (id) => noteEl(member.page, id).getByRole('button').allInnerTexts()
  assert.deepEqual(await buttons('mine'), ['Pin', 'Edit', 'Delete'])
  assert.deepEqual(await buttons('theirs'), ['Pin'], 'another member\'s note: pin only')
  assert.deepEqual(await buttons('sys'), ['Pin'], 'a system note: pin only')
  await member.context.close()

  const admin = await notesApp(notesBackend(seed()), { membership: { id: 'm-9', access_level: 'admin', joined_at: null } })
  await noteEl(admin.page, 'theirs').waitFor()
  for (const id of ['mine', 'theirs', 'sys']) assert.deepEqual(await noteEl(admin.page, id).getByRole('button').allInnerTexts(), ['Pin', 'Edit', 'Delete'], id)
  await admin.context.close()

  // The UI offered Edit (an Admin), but the server refuses (demoted meanwhile): reported, the text kept.
  const refusing = notesBackend(seed(), { admin: false, me: 'm-9' })
  const stale = await notesApp(refusing, { membership: { id: 'm-9', access_level: 'admin', joined_at: null } })
  await noteEl(stale.page, 'theirs').getByRole('button', { name: 'Edit' }).click()
  await noteEl(stale.page, 'theirs').getByLabel('Note text').fill('Changed by a former Admin')
  await noteEl(stale.page, 'theirs').getByRole('button', { name: 'Save' }).click()
  await until(async () => /Only the note’s author or an Admin/.test(await notesBox(stale.page).getByTestId('notes-error-message').innerText().catch(() => '')), 'refusal shown')
  assert.equal(await noteEl(stale.page, 'theirs').getByLabel('Note text').inputValue(), 'Changed by a former Admin', 'the text is kept')
  await stale.context.close()
})

test('D2.4a-1 a failed add keeps the draft (network failure, then a server field error); trying again sends it', async () => {
  const backend = notesBackend([])
  let posts = 0
  const onNotes = async (call, n) => {
    if (call.method === 'POST') {
      posts += 1
      if (posts === 1) return 'drop'
      if (posts === 2) return { status: 400, body: { detail: 'Some fields are not valid.', code: 'invalid_request', fields: { body: ['This field may not be blank.'] } } }
    }
    return backend.handler(call, n)
  }
  const { context, page, state } = await notesApp(null, { onNotes })
  await notesBox(page).getByTestId('notes-empty').waitFor()
  await composer(page).getByLabel('New note').fill('Keep me')
  await composer(page).getByRole('button', { name: 'Add note' }).click()
  await until(async () => /reach the server/.test(await notesBox(page).getByTestId('notes-error-message').innerText().catch(() => '')), 'network failure reported')
  assert.equal(await composer(page).getByLabel('New note').inputValue(), 'Keep me', 'the draft is kept')
  await composer(page).getByRole('button', { name: 'Add note' }).click()
  await until(async () => (await composer(page).locator('[data-error-for="note-new"]').count()) === 1, 'field error')
  assert.equal(await composer(page).locator('[data-error-for="note-new"]').innerText(), 'This field may not be blank.')
  assert.equal(await composer(page).getByLabel('New note').inputValue(), 'Keep me')
  await composer(page).getByRole('button', { name: 'Add note' }).click()
  await until(async () => (await notesBox(page).locator('[data-note-id="new-1"]').count()) === 1, 'sent on the third try')
  assert.equal(state.noteCalls.filter((c) => c.method === 'POST').length, 3, 'each attempt sent once, none retried automatically')
  await context.close()
})

test('D2.4a-1 pagination: Load more follows next, merges without duplicates; a page past the end reloads page one; a failed read can be retried', async () => {
  const notes = Array.from({ length: 5 }, (_, i) => mkNote(`n${i + 1}`, `2026-12-0${i + 1}T10:00:00Z`))
  const backend = notesBackend(notes, { pageSize: 2 })
  let gets = 0
  const onNotes = async (call, n) => {
    if (call.method === 'GET') { gets += 1; if (gets <= 2) return { status: 500, body: { detail: 'Server error.' } } } // a 5xx read is retried once by itself
    return backend.handler(call, n)
  }
  const { context, page, state } = await notesApp(null, { onNotes })
  await until(async () => (await notesBox(page).getByTestId('notes-error').count()) === 1, 'first read failed')
  await notesBox(page).getByRole('button', { name: 'Load the notes again' }).click()
  await until(async () => (await listIds(page, 'notes-list')).length === 2, 'page one')
  assert.deepEqual(await listIds(page, 'notes-list'), ['n5', 'n4'])
  // A new note arrives on the server: page 2 now starts with n4 again (shifted); it is shown once.
  backend.notes.push(mkNote('n6', '2026-12-09T10:00:00Z'))
  await notesBox(page).getByRole('button', { name: 'Load more notes' }).click()
  await until(async () => (await listIds(page, 'notes-list')).length === 3, 'page two merged')
  assert.deepEqual(await listIds(page, 'notes-list'), ['n5', 'n4', 'n3'], 'n4 not repeated')
  assert.equal(noteGets(state).at(-1).search.get('page'), '2', 'followed the server\'s next link')
  // Notes deleted on the server: page 3 is now past the end -> read again from page one.
  backend.notes = backend.notes.filter((x) => ['n6', 'n5'].includes(x.id))
  await notesBox(page).getByRole('button', { name: 'Load more notes' }).click()
  await until(async () => (await listIds(page, 'notes-list')).join() === 'n6,n5', 'reloaded from page one')
  const pages = noteGets(state).map((c) => c.search.get('page'))
  assert.deepEqual(pages.slice(-2), ['3', null], 'the invalid page, then page one again')
  assert.equal(await notesBox(page).getByRole('button', { name: 'Load more notes' }).count(), 0, 'nothing more to load')
  await context.close()
})

// --- D2.4a-1 hardening (review F1–F3, L1–L5) ---------------------------------------------------------

const noteGate = () => { let open; const shut = new Promise((r) => { open = r }); return { shut, open } }
const nap = (ms) => new Promise((r) => setTimeout(r, ms))
const fiveNotes = () => Array.from({ length: 5 }, (_, i) => mkNote(`n${i + 1}`, `2026-12-0${i + 1}T10:00:00Z`))

test('D2.4a-1 F1: a code-less 404 on page one is an ordinary error (no automatic reload, no loop); Try again reads it again', async () => {
  const backend = notesBackend([mkNote('a', '2026-12-01T10:00:00Z')])
  let gets = 0
  const onNotes = async (call, n) => {
    if (call.method === 'GET') { gets += 1; if (gets === 1) return { status: 404, body: { detail: 'Invalid page.' } } }
    return backend.handler(call, n)
  }
  const { context, page, state } = await notesApp(null, { onNotes })
  await until(async () => (await notesBox(page).getByTestId('notes-error').count()) === 1, 'error state')
  assert.match(await notesBox(page).getByTestId('notes-error').innerText(), /couldn't be loaded/)
  await nap(800)
  assert.equal(noteGets(state).length, 1, 'no automatic reset or refetch of page one')
  await notesBox(page).getByRole('button', { name: 'Load the notes again' }).click()
  await noteEl(page, 'a').waitFor()
  assert.equal(noteGets(state).length, 2)
  await context.close()
})

test('D2.4a-1 F1: a later page past the end keeps page one on screen and reads it again exactly once', async () => {
  const backend = notesBackend(fiveNotes(), { pageSize: 2 })
  const { context, page, state } = await notesApp(backend)
  await until(async () => (await listIds(page, 'notes-list')).length === 2, 'page one')
  backend.notes = backend.notes.filter((x) => x.id === 'n5' || x.id === 'n4') // page 2 is now past the end
  await notesBox(page).getByRole('button', { name: 'Load more notes' }).click()
  await until(async () => noteGets(state).length >= 3, 'page one read again')
  await nap(600)
  assert.deepEqual(noteGets(state).map((c) => c.search.get('page')), [null, '2', null], 'one reset, no loop')
  assert.deepEqual(await listIds(page, 'notes-list'), ['n5', 'n4'], 'page one stayed and is current')
  assert.equal(await notesBox(page).getByRole('button', { name: 'Load more notes' }).count(), 0)
  await context.close()
})

test('D2.4a-1 F2: a next link on another origin (a proxy) is followed on the configured backend by page number; a bad link or a failed later page keeps page one', async () => {
  const proxied = notesBackend(fiveNotes(), { pageSize: 2, nextOrigin: 'http://127.0.0.1:8765' })
  const a = await notesApp(proxied)
  await until(async () => (await listIds(a.page, 'notes-list')).length === 2, 'page one')
  await notesBox(a.page).getByRole('button', { name: 'Load more notes' }).click()
  await until(async () => (await listIds(a.page, 'notes-list')).length === 4, 'page two')
  assert.equal(noteGets(a.state).at(-1).search.get('page'), '2', 'sent to the configured API (the only origin the fake answers)')
  assert.deepEqual(a.state.unexpected, [])
  await a.context.close()

  const otherLead = notesBackend(fiveNotes(), { pageSize: 2 })
  const onNotes = async (call, n) => {
    const answer = await otherLead.handler(call, n)
    if (call.method === 'GET' && answer.body.next) answer.body.next = `${API}/api/v1/companies/${CID}/leads/L2/notes/?page=2`
    return answer
  }
  const b = await notesApp(null, { onNotes })
  await until(async () => (await listIds(b.page, 'notes-list')).length === 2, 'page one shown')
  assert.match(await notesBox(b.page).getByTestId('notes-more-error').innerText(), /unexpected next page link/)
  assert.equal(await notesBox(b.page).getByRole('button', { name: 'Load more notes' }).count(), 0, 'nothing to follow')
  await b.context.close()

  const failing = notesBackend(fiveNotes(), { pageSize: 2 })
  const c = await notesApp(null, { onNotes: async (call, n) => (call.method === 'GET' && call.search.get('page') === '2' ? { status: 500, body: { detail: 'Server error.' } } : failing.handler(call, n)) })
  await until(async () => (await listIds(c.page, 'notes-list')).length === 2, 'page one')
  await notesBox(c.page).getByRole('button', { name: 'Load more notes' }).click()
  await until(async () => (await notesBox(c.page).getByTestId('notes-more-error').count()) === 1, 'later page failed')
  assert.deepEqual(await listIds(c.page, 'notes-list'), ['n5', 'n4'], 'page one stays visible')
  await c.context.close()
})

test('D2.4a-1 F3: Load more is disabled while the refresh after a write runs; no next page is asked for meanwhile; the refreshed notes show', async () => {
  const backend = notesBackend(fiveNotes(), { pageSize: 2 })
  let hold = null
  const onNotes = async (call, n) => {
    if (call.method === 'GET' && hold) { const h = hold; hold = null; await h.shut }
    return backend.handler(call, n)
  }
  const { context, page, state } = await notesApp(null, { onNotes })
  await until(async () => (await listIds(page, 'notes-list')).length === 2, 'page one')
  await notesBox(page).getByRole('button', { name: 'Load more notes' }).click()
  await until(async () => (await listIds(page, 'notes-list')).length === 4, 'two pages')
  const held = noteGate()
  hold = held
  await noteEl(page, 'n2').getByRole('button', { name: /^Pin/ }).click()
  await until(async () => state.noteCalls.filter((c) => c.method === 'GET').length === 3, 'the refresh is in flight (held)')
  const loadMore = notesBox(page).getByRole('button', { name: 'Load more notes' })
  assert.equal(await loadMore.isDisabled(), true, 'disabled during the refresh')
  await loadMore.click({ force: true })
  await nap(300)
  assert.equal(noteGets(state).filter((c) => c.search.get('page') === '3').length, 0, 'no next page asked for during the refresh')
  held.open()
  await until(async () => (await listIds(page, 'pinned-notes')).join() === 'n2', 'refreshed: n2 pinned')
  assert.deepEqual(await listIds(page, 'notes-list'), ['n5', 'n4', 'n3'], 'the refreshed pages, no duplicates')
  await context.close()
})

test('D2.4a-1 L1: a double submit sends exactly one POST', async () => {
  const backend = notesBackend([])
  const held = noteGate()
  const onNotes = async (call, n) => { if (call.method === 'POST') await held.shut; return backend.handler(call, n) }
  const { context, page, state } = await notesApp(null, { onNotes })
  await notesBox(page).getByTestId('notes-empty').waitFor()
  await composer(page).getByLabel('New note').fill('Only once')
  await composer(page).evaluate((form) => { form.requestSubmit(); form.requestSubmit(); form.requestSubmit() })
  await nap(300)
  held.open()
  await until(async () => (await notesBox(page).locator('[data-note-id="new-1"]').count()) === 1, 'added')
  await nap(200)
  assert.equal(state.noteCalls.filter((c) => c.method === 'POST').length, 1)
  await context.close()
})

test('D2.4a-1 L2 + keyboard: controls name their note; the confirmation names it too; Escape cancels and Enter confirms', async () => {
  const backend = notesBackend([mkNote('a', '2026-12-20T15:30:00Z', { author: N_OTHER }), mkNote('s', '2026-12-10T08:00:00Z', { author: null, pinned: true })])
  const { context, page, state } = await notesApp(backend)
  await noteEl(page, 'a').waitFor()
  const names = await noteEl(page, 'a').getByRole('button').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
  assert.equal(names.length, 3)
  assert.match(names[0], /^Pin note by Ben Other, Dec 20, 2026, \d{1,2}:\d{2} (AM|PM)$/)
  assert.match(names[1], /^Edit note by Ben Other, Dec 20, 2026/)
  assert.match(names[2], /^Delete note by Ben Other, Dec 20, 2026/)
  assert.match(await noteEl(page, 's').getByRole('button', { name: /^Unpin note by System/ }).getAttribute('aria-label'), /^Unpin note by System, Dec 10, 2026/)

  const del = noteEl(page, 'a').getByRole('button', { name: /^Delete note by Ben Other/ })
  await del.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await dialog.waitFor()
  const text = await dialog.innerText()
  assert.match(text, /The note by Ben Other, Dec 20, 2026, .* will be removed from the lead\./)
  assert.doesNotMatch(text, /Note a/, 'the note\'s text is not repeated')
  await page.keyboard.press('Escape')
  await until(async () => (await page.getByRole('dialog').count()) === 0, 'Escape closed it')
  assert.equal(state.noteCalls.filter((c) => c.method === 'DELETE').length, 0, 'Escape: nothing sent')
  await del.focus()
  await page.keyboard.press('Enter')
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).focus()
  await page.keyboard.press('Enter')
  await until(async () => (await noteEl(page, 'a').count()) === 0, 'Enter confirmed')
  assert.deepEqual(state.noteCalls.filter((c) => c.method === 'DELETE').map((c) => c.noteId), ['a'])

  await noteEl(page, 's').getByRole('button', { name: /^Unpin/ }).focus()
  await page.keyboard.press('Space')
  await until(async () => state.noteCalls.some((c) => c.method === 'PATCH'), 'unpinned from the keyboard')
  assert.deepEqual(state.noteCalls.filter((c) => c.method === 'PATCH').map((c) => [c.noteId, c.body]), [['s', { pinned: false }]])
  await context.close()
})

test('D2.4a-1 L3 + L4: errors are tied to their field (aria-describedby), announced once (no toast); long pasted text is kept whole and refused', async () => {
  const backend = notesBackend([mkNote('a', '2026-12-01T10:00:00Z')])
  const onNotes = async (call, n) => (call.method === 'PATCH' ? { status: 400, body: { detail: 'Some fields are not valid.', code: 'invalid_request', fields: { body: ['Too long for the server.'] } } } : backend.handler(call, n))
  const { context, page, state } = await notesApp(null, { onNotes })
  await noteEl(page, 'a').waitFor()
  const box = composer(page).getByLabel('New note')
  const long = 'x'.repeat(11_500)
  await box.fill(long)
  assert.equal((await box.inputValue()).length, 11_500, 'nothing cut off')
  assert.match(await composer(page).getByTestId('note-count').innerText(), /11,500 \/ 10,000/)
  await composer(page).getByRole('button', { name: 'Add note' }).click()
  const error = composer(page).locator('[data-error-for="note-new"]')
  assert.match(await error.innerText(), /at most 10,000 characters/)
  assert.equal(await box.getAttribute('aria-invalid'), 'true')
  assert.equal(await box.getAttribute('aria-describedby'), await error.getAttribute('id'))
  assert.equal(state.noteCalls.filter((c) => c.method === 'POST').length, 0, 'nothing sent')
  assert.equal((await box.inputValue()).length, 11_500, 'still all there')

  await noteEl(page, 'a').getByRole('button', { name: /^Edit/ }).click()
  await noteEl(page, 'a').getByLabel('Note text').fill('Changed')
  await noteEl(page, 'a').getByRole('button', { name: 'Save' }).click()
  const editError = noteEl(page, 'a').locator('[data-error-for="note-edit"]')
  await editError.waitFor()
  assert.equal(await editError.innerText(), 'Too long for the server.')
  assert.equal(await noteEl(page, 'a').getByLabel('Note text').getAttribute('aria-describedby'), await editError.getAttribute('id'))
  assert.equal(await notesBox(page).getByTestId('notes-error-message').count(), 0, 'a field error is shown beside the field only')
  assert.doesNotMatch(await toastText(page).catch(() => ''), /Too long/, 'and not again as a toast')
  await context.close()
})

test('D2.4a-1 L5: editing a note deleted meanwhile keeps the unsaved text to copy or reuse; the list is refreshed; nothing retried', async () => {
  const backend = notesBackend([mkNote('a', '2026-12-02T10:00:00Z'), mkNote('b', '2026-12-01T10:00:00Z')])
  const { context, page, state } = await notesApp(backend)
  await noteEl(page, 'a').waitFor()
  await noteEl(page, 'a').getByRole('button', { name: /^Edit/ }).click()
  await noteEl(page, 'a').getByLabel('Note text').fill('My careful rewrite')
  backend.notes = backend.notes.filter((x) => x.id !== 'a') // someone deletes it meanwhile
  await noteEl(page, 'a').getByRole('button', { name: 'Save' }).click()
  const orphan = notesBox(page).getByTestId('note-orphan')
  await orphan.waitFor()
  assert.match(await orphan.innerText(), /This note was deleted, so your changes weren't saved/)
  assert.equal(await orphan.getByLabel('Unsaved note text').inputValue(), 'My careful rewrite')
  await until(async () => (await noteEl(page, 'a').count()) === 0, 'the deleted note left the list')
  assert.match(await notesBox(page).getByTestId('notes-error-message').innerText(), /no longer exists/)
  assert.equal(state.noteCalls.filter((c) => c.method === 'PATCH').length, 1, 'not retried')
  await orphan.getByRole('button', { name: 'Use as a new note' }).click()
  assert.equal(await composer(page).getByLabel('New note').inputValue(), 'My careful rewrite')
  assert.equal(await notesBox(page).getByTestId('note-orphan').count(), 0)
  await context.close()
})

test('D2.4a-1 lead_not_found on a write is reported and the draft is kept', async () => {
  const backend = notesBackend([])
  const onNotes = async (call, n) => (call.method === 'POST' ? { status: 404, body: { detail: 'No such lead.', code: 'lead_not_found' } } : backend.handler(call, n))
  const { context, page } = await notesApp(null, { onNotes })
  await notesBox(page).getByTestId('notes-empty').waitFor()
  await composer(page).getByLabel('New note').fill('Still here')
  await composer(page).getByRole('button', { name: 'Add note' }).click()
  await until(async () => /no longer exists or isn’t available/.test(await notesBox(page).getByTestId('notes-error-message').innerText().catch(() => '')), 'reported')
  assert.equal(await composer(page).getByLabel('New note').inputValue(), 'Still here')
  await context.close()
})

// --- D2.4b-1: Lead Detail tags (pills and the "Tags on this deal" picker) -----------------------------

const T_MOT = 'cccccccc-0000-4000-8000-000000000001'
const T_PRO = 'cccccccc-0000-4000-8000-000000000002'
const T_VAC = 'cccccccc-0000-4000-8000-000000000003'
const T_ABS = 'cccccccc-0000-4000-8000-000000000004'
const CTAGS = [
  { ...tagItem(T_MOT, 'Motivated'), color: '#22c55e' }, { ...tagItem(T_PRO, 'Probate'), color: '#a855f7' },
  { ...tagItem(T_VAC, 'Vacant Lot'), color: '' }, { ...tagItem(T_ABS, 'Absentee Owner'), color: '#3b82f6' },
]
const tref = (id) => { const t = CTAGS.find((x) => x.id === id); return { id: t.id, name: t.name, color: t.color } }
const salesLead = (tags = [], version = 5) => ({ ...leadDetail('L1', 1042, DISC, version), source: ref('src-1', 'website', 'Website'), vendor: ref('ven-1', 'ppl', 'PPL Vendor'), tags })
const opsLead = (tags = [], version = 5) => ({ ...eLead(xDeal(), version), tags })

/** A server for the tag writes: PUT adds (a new tag raises the version), DELETE removes; repeats change nothing. */
function tagServer(box) {
  return async (call) => {
    const has = box.lead.tags.some((t) => t.id === call.tagId)
    if (!CTAGS.some((t) => t.id === call.tagId)) return { status: 404, body: { detail: 'No such tag.', code: 'tag_not_found' } }
    if (call.method === 'PUT' && !has) box.lead = { ...box.lead, version: box.lead.version + 1, tags: [...box.lead.tags, tref(call.tagId)].sort((a, b) => a.name.localeCompare(b.name)) }
    if (call.method === 'DELETE' && has) box.lead = { ...box.lead, version: box.lead.version + 1, tags: box.lead.tags.filter((t) => t.id !== call.tagId) }
    return { status: 200, body: box.lead }
  }
}

async function tagsApp(lead, { permissions = EDITOR, onLeadTag, ...extra } = {}) {
  const box = { lead }
  const server = tagServer(box)
  const app = await openApp({
    permissions, boards: PICKER_BOARDS, moveForms: handoffForms(),
    onLead: async () => ({ status: 200, body: box.lead }),
    onTags: async () => ({ status: 200, body: CTAGS }),
    onLeadTag: onLeadTag ? (call, n) => onLeadTag(call, n, box, server) : server,
    ...extra,
  })
  await signInTo(app.page, '/leads/L1')
  await leadPage(app.page).waitFor()
  return { ...app, box }
}
const tagControl = (page) => page.getByTestId('lead-tags-control')
const tagPicker = (page) => page.getByTestId('lead-tags-picker')
const tagOption = (page, name) => tagPicker(page).getByRole('button', { name, exact: true })
const pillNames = (page) => page.getByTestId('lead-tag').allInnerTexts()
const optionNames = (page) => tagPicker(page).locator('button[data-tag-id]').evaluateAll((els) => els.map((e) => e.querySelector('.truncate').textContent))
const onNames = (page) => tagPicker(page).locator('button[aria-pressed="true"]').evaluateAll((els) => els.map((e) => e.querySelector('.truncate').textContent))
async function openTags(page) {
  await tagControl(page).click()
  await tagPicker(page).waitFor()
  await until(async () => (await tagPicker(page).locator('button[data-tag-id]').count()) > 0, 'the tag list')
}

test('D2.4b-1 pills: the lead\'s tags in their colours (tint and outline), after the source and vendor chips; not clickable; compact control', async () => {
  const { context, page, errors } = await tagsApp(salesLead([tref(T_MOT), tref(T_VAC)]))
  const chips = await page.getByTestId('lead-chips').locator(':scope > *').evaluateAll((els) => els.map((e) => e.dataset.testid ?? e.tagName))
  assert.deepEqual(chips, ['lead-source-chip', 'lead-vendor-chip', 'lead-tag', 'lead-tag', 'lead-tags-control'], 'source, vendor, tags, then the control')
  assert.deepEqual(await pillNames(page), ['Motivated', 'Vacant Lot'])
  const style = await page.locator(`[data-testid=lead-tag][data-tag-id="${T_MOT}"]`).evaluate((e) => { const s = getComputedStyle(e); return [s.borderTopColor, s.backgroundColor, s.borderTopLeftRadius, e.tagName] })
  assert.deepEqual(style.slice(0, 2), ['rgb(34, 197, 94)', 'rgba(34, 197, 94, 0.12)'], 'the tag\'s own colour: outline and tint')
  assert.notEqual(style[2], '0px', 'rounded')
  assert.equal(style[3], 'SPAN', 'a pill is not a button or link')
  assert.equal(await page.locator(`[data-testid=lead-tag][data-tag-id="${T_VAC}"]`).getAttribute('style'), null, 'no colour: the neutral pill')
  const control = tagControl(page)
  assert.equal(await control.getAttribute('aria-label'), 'Tags on this deal')
  assert.equal(await control.getAttribute('title'), 'Tags on this deal')
  assert.equal((await control.innerText()).trim(), '', 'compact: icons only, no "Tag +"')
  assert.equal(await control.locator('svg').count(), 2, 'a tag icon and a plus')
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.4b-1 picker: "Tag +" when empty; heading, search, colours and ON; Escape and an outside click close it; focus returns', async () => {
  const empty = await tagsApp(salesLead([]))
  assert.equal((await tagControl(empty.page).innerText()).trim(), 'Tag +')
  assert.equal(await empty.page.getByTestId('lead-tag').count(), 0)
  await empty.context.close()

  const app = await tagsApp(salesLead([tref(T_PRO)]))
  await openTags(app.page)
  const picker = tagPicker(app.page)
  assert.equal(await picker.getByRole('heading').innerText(), 'TAGS, PICK ANY NUMBER')
  const search = picker.getByRole('searchbox', { name: 'Find or make a tag' })
  assert.equal(await search.getAttribute('placeholder'), 'Find or make a tag')
  await until(async () => await search.evaluate((e) => e === document.activeElement), 'the search has focus')
  assert.deepEqual(await optionNames(app.page), ['Absentee Owner', 'Motivated', 'Probate', 'Vacant Lot'], 'every company tag, by name')
  assert.deepEqual(await onNames(app.page), ['Probate'])
  assert.match(await tagOption(app.page, 'Probate').innerText(), /ON/)
  assert.doesNotMatch(await tagOption(app.page, 'Motivated').innerText(), /ON/)
  assert.equal(await picker.getByRole('button', { name: /save/i }).count(), 0, 'no Save')
  assert.equal(await picker.getByText(/create|make "/i).count(), 0, 'no create action in this milestone')
  const swatch = await tagOption(app.page, 'Motivated').locator('span').first().evaluate((e) => getComputedStyle(e).backgroundColor)
  assert.equal(swatch, 'rgb(34, 197, 94)')

  await app.page.keyboard.press('Escape')
  await until(async () => (await tagPicker(app.page).count()) === 0, 'Escape closed it')
  assert.equal(await tagControl(app.page).evaluate((e) => e === document.activeElement), true, 'focus back on the control')
  await openTags(app.page)
  await app.page.getByRole('heading', { level: 1 }).click()
  await until(async () => (await tagPicker(app.page).count()) === 0, 'an outside click closed it')
  assert.equal(app.state.leadTagCalls.length, 0, 'opening and closing writes nothing')
  await app.context.close()
})

test('D2.4b-1 search: case-insensitive, anywhere in the name; keyboard reaches the results', async () => {
  const { context, page, state } = await tagsApp(salesLead([]))
  await openTags(page)
  const search = tagPicker(page).getByRole('searchbox', { name: 'Find or make a tag' })
  await search.fill('OWN')
  assert.deepEqual(await optionNames(page), ['Absentee Owner'])
  await search.fill('at')
  assert.deepEqual(await optionNames(page), ['Motivated', 'Probate'])
  await search.fill('  lot')
  assert.deepEqual(await optionNames(page), ['Vacant Lot'])
  await search.fill('zzz')
  assert.match(await tagPicker(page).getByTestId('tags-none').innerText(), /No tags match “zzz”/)
  await search.fill('a')
  await search.press('ArrowDown')
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Absentee Owner')
  await page.keyboard.press('ArrowDown')
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Motivated')
  await page.keyboard.press('Enter')
  await until(() => state.leadTagCalls.length === 1, 'Enter applies the focused tag')
  assert.deepEqual(state.leadTagCalls.map((c) => [c.method, c.tagId]), [['PUT', T_MOT]])
  await context.close()
})

test('D2.4b-1 add and remove: one PUT / one DELETE each, applied at once; the returned lead (and version) replaces the shown one; no lead re-read', async () => {
  const { context, page, state, errors } = await tagsApp(salesLead([], 5))
  await openTags(page)
  await tagOption(page, 'Motivated').click()
  await until(async () => (await leadVersion(page)) === '6', 'the answer\'s version')
  assert.deepEqual(state.leadTagCalls.map((c) => [c.method, c.leadId, c.tagId, c.body]), [['PUT', 'L1', T_MOT, null]], 'one PUT, no body')
  assert.deepEqual(await pillNames(page), ['Motivated'])
  assert.deepEqual(await onNames(page), ['Motivated'], 'ON at once; the picker stays open')
  await tagOption(page, 'Probate').click()
  await until(async () => (await leadVersion(page)) === '7', 'second add')
  await tagOption(page, 'Motivated').click()
  await until(async () => (await leadVersion(page)) === '8', 'removed')
  assert.deepEqual(state.leadTagCalls.map((c) => [c.method, c.tagId]), [['PUT', T_MOT], ['PUT', T_PRO], ['DELETE', T_MOT]])
  assert.deepEqual(await pillNames(page), ['Probate'])
  assert.deepEqual(await onNames(page), ['Probate'])
  assert.equal(state.leadCalls.length, 1, 'the answers are used; the lead is not read again')
  assert.deepEqual(errors, [])
  await context.close()
})

test('D2.4b-1 rapid clicks: a double click is one PUT; a click on another tag while one write is in flight is ignored; the final state is the server\'s', async () => {
  const held = noteGate()
  let first = true
  const { context, page, state } = await tagsApp(salesLead([], 5), {
    onLeadTag: async (call, n, box, server) => { if (first) { first = false; await held.shut } return server(call) },
  })
  await openTags(page)
  await tagOption(page, 'Motivated').dblclick()
  // Clicked anyway while marked busy (aria-disabled): the handler itself must ignore them.
  await tagOption(page, 'Probate').click({ force: true })
  await tagOption(page, 'Motivated').click({ force: true })
  await nap(300)
  assert.equal(state.leadTagCalls.length, 1, 'only the first click was sent while it was in flight')
  assert.equal(await tagOption(page, 'Probate').getAttribute('aria-disabled'), 'true')
  held.open()
  await until(async () => (await leadVersion(page)) === '6', 'the one write answered')
  assert.deepEqual(await pillNames(page), ['Motivated'])
  await tagOption(page, 'Probate').click()
  await until(async () => (await leadVersion(page)) === '7', 'the next write once the first settled')
  assert.deepEqual(state.leadTagCalls.map((c) => [c.method, c.tagId]), [['PUT', T_MOT], ['PUT', T_PRO]])
  assert.deepEqual(await pillNames(page), ['Motivated', 'Probate'])
  await context.close()
})

test('D2.4b-1 a late answer older than the shown lead never replaces it (versions only grow)', async () => {
  const { context, page } = await tagsApp(salesLead([tref(T_PRO)], 9), {
    onLeadTag: async () => ({ status: 200, body: salesLead([tref(T_MOT)], 4) }),
  })
  await openTags(page)
  await tagOption(page, 'Motivated').click()
  await nap(500)
  assert.equal(await leadVersion(page), '9')
  assert.deepEqual(await pillNames(page), ['Probate'])
  await context.close()
})

test('D2.4b-1 read only: the tags are shown, the control is not offered, nothing can be written', async () => {
  const { context, page, state } = await tagsApp(salesLead([tref(T_MOT)]), { permissions: VIEW_ONLY })
  assert.deepEqual(await pillNames(page), ['Motivated'])
  assert.equal(await tagControl(page).count(), 0)
  assert.equal(await page.getByRole('button', { name: 'Tags on this deal' }).count(), 0)
  assert.equal(state.leadTagCalls.length, 0)
  await context.close()
})

test('D2.4b-1 refusals: 403 is reported and nothing changes; 404 tag_not_found is reported and the lead and tags are read again; a lost answer re-reads the lead; nothing retried', async () => {
  let answer = { status: 403, body: { detail: 'Not allowed.', code: 'not_authorized' } }
  const { context, page, state } = await tagsApp(salesLead([], 5), { onLeadTag: async () => answer })
  await openTags(page)
  await tagOption(page, 'Motivated').click()
  await until(async () => (await tagPicker(page).getByTestId('tags-error').count()) === 1, '403 shown')
  assert.equal(await tagPicker(page).getByRole('alert').innerText(), 'You don’t have permission to change tags on this lead.')
  assert.deepEqual([await leadVersion(page), state.leadCalls.length, state.leadTagCalls.length], ['5', 1, 1], 'nothing changed, nothing re-read, not retried')
  assert.equal(await page.getByTestId('lead-tag').count(), 0)

  answer = { status: 404, body: { detail: 'No such tag.', code: 'tag_not_found' } }
  const tagReads = state.tagCalls
  await tagOption(page, 'Probate').click()
  await until(async () => /This tag no longer exists/.test(await tagPicker(page).getByTestId('tags-error').innerText()), '404 shown')
  await until(() => state.leadCalls.length === 2 && state.tagCalls > tagReads, 'the lead and the tags read again')
  assert.equal(state.leadTagCalls.length, 2)

  answer = 'drop'
  await tagOption(page, 'Vacant Lot').click()
  await until(async () => /couldn’t be confirmed/.test(await tagPicker(page).getByTestId('tags-error').innerText()), 'network failure shown')
  await until(() => state.leadCalls.length === 3, 'the lead read again to learn the outcome')
  assert.equal(state.leadTagCalls.length, 3, 'the PUT was not sent again')
  await context.close()
})

test('D2.4b-1 lead_not_found and a malformed answer are reported; the lead is read again', async () => {
  let answer = { status: 404, body: { detail: 'No such lead.', code: 'lead_not_found' } }
  const { context, page, state } = await tagsApp(salesLead([], 5), { onLeadTag: async () => answer })
  await openTags(page)
  await tagOption(page, 'Motivated').click()
  await until(async () => /no longer exists or isn’t available/.test(await tagPicker(page).getByTestId('tags-error').innerText().catch(() => '')), 'reported')
  await until(() => state.leadCalls.length === 2, 'read again')
  await context.close()

  const bad = await tagsApp(salesLead([], 5), { onLeadTag: async () => ({ status: 200, body: { ok: true } }) })
  await openTags(bad.page)
  await tagOption(bad.page, 'Motivated').click()
  await until(async () => /unexpected answer/.test(await tagPicker(bad.page).getByTestId('tags-error').innerText().catch(() => '')), 'malformed answer reported')
  assert.equal(await leadVersion(bad.page), '5', 'never cached as the lead')
  await until(() => bad.state.leadCalls.length === 2, 'read again')
  await bad.context.close()
})

test('D2.4b-1 Operations lead: the same pills, picker and catalogue as a Sales lead', async () => {
  const { context, page, state } = await tagsApp(opsLead([tref(T_ABS)], 5))
  await page.getByTestId('deal-acquisitions').waitFor()
  assert.deepEqual(await pillNames(page), ['Absentee Owner'])
  await openTags(page)
  assert.deepEqual(await optionNames(page), ['Absentee Owner', 'Motivated', 'Probate', 'Vacant Lot'])
  await tagOption(page, 'Probate').click()
  await until(async () => (await leadVersion(page)) === '6', 'applied')
  assert.deepEqual(state.leadTagCalls.map((c) => [c.method, c.tagId]), [['PUT', T_PRO]])
  assert.deepEqual(await pillNames(page), ['Absentee Owner', 'Probate'])
  await context.close()
})

test('D2.4b-1 an open Acquisitions form saved after a tag change sends the new lead version and only its own change (no stale-version conflict)', async () => {
  const { context, page, state, box } = await tagsApp(opsLead([], 5), {
    onDealEdit: async () => ({ status: 200, body: { ...box.lead, arv: '260000.00', version: box.lead.version + 1 } }),
  })
  await acq(page).getByRole('button', { name: 'Edit acquisitions' }).click()
  await acqInput(page, 'ARV').fill('260,000')
  await openTags(page)
  await tagOption(page, 'Motivated').click()
  await until(async () => (await leadVersion(page)) === '6', 'the tag write raised the version')
  await page.keyboard.press('Escape')
  await until(async () => (await tagPicker(page).count()) === 0, 'closed')
  assert.equal(await acqInput(page, 'ARV').inputValue(), '260,000', 'the draft survived the tag change')
  await acqForm(page).getByRole('button', { name: 'Save' }).click()
  await until(() => state.dealEditCalls.length === 1, 'saved')
  assert.deepEqual(state.dealEditCalls[0].body, { expected_version: 6, arv: '260000.00' }, 'the current version, and only the ARV')
  await until(async () => (await leadVersion(page)) === '7', 'the save answer')
  assert.deepEqual(await pillNames(page), ['Motivated'], 'the tag stays')
  await context.close()
})

// --- D2.4b-1 review: overlapping lead writes (M1), the catalogue's state (L1), a late failure (L3), the control's name (L4)

/** An Operations lead with its deal; tag, expense and Dispositions writes go to one server-side lead (`srv.lead`). */
async function writesApp({ onLeadTag, onExpense, onDealEdit } = {}) {
  const srv = {}
  const app = await tagsApp(opsLead([], 5), {
    onLeadTag: onLeadTag && ((call, n, box, server) => onLeadTag(call, n, box, server)),
    onExpense: onExpense && ((call, n) => onExpense(call, n, srv.box)),
    onDealEdit: onDealEdit && ((call, n) => onDealEdit(call, n, srv.box)),
  })
  srv.box = app.box
  await expensesBox(app.page).waitFor()
  return app
}
/** The server adds the expense to the current lead (neither the lead's nor the deal's version changes [CODE: backend]). */
const addExpenseOn = (box) => {
  const d = box.lead.current_deal
  box.lead = { ...box.lead, current_deal: { ...d, expenses: [...d.expenses, xp(d.expenses.length + 1, 'rehab', 'Rehab', '100.00')], expenses_total: '100.00', profit: '14900.00' } }
  return { status: 201, body: box.lead }
}
async function sendExpense(page) {
  await expensesBox(page).getByRole('button', { name: '+ Add' }).click()
  await expenseForm(page).getByLabel('Amount').fill('100')
  await expenseForm(page).getByRole('button', { name: 'Add expense' }).click()
}
async function sendTag(page, name) {
  await openTags(page)
  await tagOption(page, name).click()
}
/** What the page shows of the lead: its version, tags, expenses and Revenue. */
async function shown(page) {
  return { version: await leadVersion(page), tags: await pillNames(page), expenses: await expenseRows(page), revenue: await dealText(page, 'revenue') }
}

test('D2.4b-1 M1: tag write processed first, expense second, answers arrive reversed: the page ends on the server\'s lead (tag and expense, v6)', async () => {
  const tagHeld = noteGate()
  const { context, page, state, box } = await writesApp({
    onLeadTag: async (call, _n, _b, server) => { const answer = await server(call); await tagHeld.shut; return answer },
    onExpense: async (_call, _n, b) => addExpenseOn(b),
  })
  await sendTag(page, 'Motivated')
  await until(() => state.leadTagCalls.length === 1, 'the tag write reached the server')
  await page.keyboard.press('Escape')
  const reads = state.leadCalls.length
  await sendExpense(page)
  await until(() => state.expenseCalls.length === 1, 'the expense write reached the server')
  await until(async () => (await expenseForm(page).count()) === 0, 'the expense answered first')
  assert.equal(state.leadCalls.length, reads, 'no read while the tag write is still in flight')
  tagHeld.open()
  await until(async () => (await expenseRows(page)).length === 1 && (await pillNames(page)).length === 1, 'the server\'s lead shown')
  assert.equal(state.leadCalls.length, reads + 1, 'one read of the lead, after both writes finished')
  assert.deepEqual(await shown(page), { version: '6', tags: ['Motivated'], expenses: [['Rehab', '', '$100']], revenue: '$15,000' })
  assert.equal(box.lead.version, 6)
  await context.close()
})

test('D2.4b-1 M1: expense write processed first, tag second, answers arrive reversed: the page ends on the server\'s lead (tag and expense, v6)', async () => {
  const expenseHeld = noteGate()
  const { context, page, state } = await writesApp({
    onExpense: async (_call, _n, b) => { const answer = addExpenseOn(b); await expenseHeld.shut; return answer },
  })
  await sendExpense(page)
  await until(() => state.expenseCalls.length === 1, 'the expense write reached the server')
  const reads = state.leadCalls.length
  await sendTag(page, 'Probate')
  await until(() => state.leadTagCalls.length === 1, 'the tag write reached the server')
  await until(async () => (await tagOption(page, 'Probate').getAttribute('aria-disabled')) === null, 'the tag answered first')
  assert.equal(state.leadCalls.length, reads, 'no read while the expense write is still in flight')
  expenseHeld.open()
  await until(async () => (await expenseForm(page).count()) === 0, 'the expense answered')
  await until(async () => (await expenseRows(page)).length === 1 && (await pillNames(page)).length === 1, 'the server\'s lead shown')
  assert.equal(state.leadCalls.length, reads + 1, 'one read of the lead, after both writes finished')
  assert.deepEqual(await shown(page), { version: '6', tags: ['Probate'], expenses: [['Rehab', '', '$100']], revenue: '$15,000' })
  await context.close()
})

test('D2.4b-1 M1: Dispositions processed first, expense second, answers reversed (the lead version never moves): both are shown, and the next save carries the new deal version', async () => {
  const dispoHeld = noteGate()
  const { context, page, state } = await writesApp({
    onDealEdit: async (call, n, b) => {
      const d = b.lead.current_deal
      if (n === 1) {
        b.lead = { ...b.lead, current_deal: { ...d, revenue: call.body.revenue, profit: '17900.00', version: d.version + 1 } }
        const answer = { status: 200, body: b.lead }
        await dispoHeld.shut
        return answer
      }
      b.lead = { ...b.lead, current_deal: { ...d, revenue: call.body.revenue ?? d.revenue, version: d.version + 1 } }
      return { status: 200, body: b.lead }
    },
    onExpense: async (_call, _n, b) => addExpenseOn(b),
  })
  await dispo(page).getByRole('button', { name: 'Edit dispositions' }).click()
  await dispoForm(page).getByLabel('Revenue').fill('18000')
  await dispoForm(page).getByRole('button', { name: 'Save' }).click()
  await until(() => state.dealEditCalls.length === 1, 'Dispositions reached the server')
  const reads = state.leadCalls.length
  await sendExpense(page)
  await until(async () => (await expenseForm(page).count()) === 0, 'the expense answered first')
  assert.equal(state.leadCalls.length, reads)
  dispoHeld.open()
  await until(async () => (await dispoForm(page).count()) === 0, 'Dispositions answered')
  await until(async () => (await expenseRows(page)).length === 1 && (await dealText(page, 'revenue')) === '$18,000', 'the server\'s lead shown')
  assert.equal(state.leadCalls.length, reads + 1)
  assert.deepEqual(await shown(page), { version: '5', tags: [], expenses: [['Rehab', '', '$100']], revenue: '$18,000' })

  await dispo(page).getByRole('button', { name: 'Edit dispositions' }).click()
  await dispoForm(page).getByLabel('Revenue').fill('19000')
  await dispoForm(page).getByRole('button', { name: 'Save' }).click()
  await until(() => state.dealEditCalls.length === 2, 'saved again')
  assert.deepEqual(state.dealEditCalls[1].body, { expected_version: 3, revenue: '19000.00' }, 'the deal version from the server\'s lead')
  await context.close()
})

test('D2.4b-1 M1: writes one after another need no extra read: each answer is applied as it arrives', async () => {
  const { context, page, state } = await writesApp({ onExpense: async (_call, _n, b) => addExpenseOn(b) })
  const reads = state.leadCalls.length
  await sendTag(page, 'Motivated')
  await until(async () => (await pillNames(page)).length === 1, 'tag shown')
  await page.keyboard.press('Escape')
  await sendExpense(page)
  await until(async () => (await expenseRows(page)).length === 1, 'expense shown')
  assert.deepEqual(await pillNames(page), ['Motivated'], 'the expense answer carries the tag')
  await nap(150)
  assert.equal(state.leadCalls.length, reads, 'no read of the lead')
  await context.close()
})

test('D2.4b-1 L1: a tagged lead lists its tags at once and says the company\'s tags are loading, then that they failed (after the retry), with Try again', async () => {
  const held = noteGate()
  const { context, page, state } = await tagsApp(salesLead([tref(T_PRO)]), {
    onTags: async (n) => {
      if (n === 1) { await held.shut; return { status: 503, body: { detail: 'Tags are resting.', code: 'error' } } }
      if (n === 2) return { status: 503, body: { detail: 'Tags are resting.', code: 'error' } }
      return { status: 200, body: CTAGS }
    },
  })
  await tagControl(page).click()
  await tagPicker(page).waitFor()
  await until(async () => (await tagPicker(page).getByTestId('tags-loading').count()) === 1, 'loading said')
  assert.equal(await tagPicker(page).getByTestId('tags-loading').getAttribute('role'), 'status')
  assert.deepEqual(await optionNames(page), ['Probate'], 'the lead\'s tag is listed while the catalogue loads')
  assert.deepEqual(await onNames(page), ['Probate'])
  held.open()
  await until(async () => (await tagPicker(page).getByTestId('tags-load-error').count()) === 1, 'the failure said', 6000)
  assert.equal(state.tagCalls, 2, 'retried once, then reported')
  assert.match(await tagPicker(page).getByTestId('tags-load-error').innerText(), /The company's tags couldn't be loaded\. Tags are resting\./)
  assert.equal(await tagPicker(page).getByTestId('tags-loading').count(), 0)
  assert.deepEqual(await optionNames(page), ['Probate'], 'the lead\'s tag is still listed')
  assert.deepEqual(await pillNames(page), ['Probate'], 'and its pill')
  await tagPicker(page).getByRole('button', { name: 'Try again' }).click()
  await until(async () => (await optionNames(page)).length === 4, 'the catalogue loaded')
  assert.equal(await tagPicker(page).getByTestId('tags-load-error').count(), 0)
  await context.close()
})

test('D2.4b-1 L3: a tag write that fails after the picker was closed shows no error when it is opened again', async () => {
  for (const reopen of ['before the failure arrives', 'after it arrived']) {
    const held = noteGate()
    const { context, page, state } = await tagsApp(salesLead([]), {
      onLeadTag: async () => { await held.shut; return { status: 403, body: { detail: 'No.', code: 'not_authorized' } } },
    })
    await sendTag(page, 'Motivated')
    await until(() => state.leadTagCalls.length === 1, `${reopen}: sent`)
    await page.keyboard.press('Escape')
    await until(async () => (await tagPicker(page).count()) === 0, 'closed')
    if (reopen === 'before the failure arrives') { await openTags(page); held.open() } else { held.open(); await openTags(page) }
    await until(async () => (await tagOption(page, 'Motivated').getAttribute('aria-disabled')) === null, `${reopen}: the write finished`)
    await nap(100)
    assert.equal(await tagPicker(page).getByTestId('tags-error').count(), 0, `${reopen}: no stale error`)
    await context.close()
  }
})

test('D2.4b-1 L4: the empty control\'s accessible name contains its visible "Tag +"; the title stays "Tags on this deal"', async () => {
  const empty = await tagsApp(salesLead([]))
  const control = tagControl(empty.page)
  assert.equal((await control.innerText()).trim(), 'Tag +')
  assert.equal(await control.getAttribute('aria-label'), 'Tag +: Tags on this deal')
  assert.equal(await control.getAttribute('title'), 'Tags on this deal')
  assert.equal(await empty.page.getByRole('button', { name: /^Tag \+/ }).count(), 1, 'reachable by its visible text')
  assert.equal(await empty.page.getByRole('button', { name: 'Tags on this deal' }).count(), 1, 'and by the LEO title')
  await empty.context.close()
  const tagged = await tagsApp(salesLead([tref(T_MOT)]))
  assert.equal(await tagControl(tagged.page).getAttribute('aria-label'), 'Tags on this deal', 'compact (icons only): the title is the name')
  await tagged.context.close()
})

// --- DealEditing lost-update guard: the editing session's frozen baseline ----------------------------

/** Puts a tag on the lead through the picker and closes it again (an unrelated write that refreshes the cached lead). */
async function tagViaPicker(page, name, version) {
  await openTags(page)
  await tagOption(page, name).click()
  await until(async () => (await leadVersion(page)) === version, `the tag write (v${version})`)
  await page.keyboard.press('Escape')
  await until(async () => (await tagPicker(page).count()) === 0, 'picker closed')
}
/**
 * A tag server whose answer also carries `external` (someone else's change made meanwhile). A lead
 * change raises the lead's version; a deal-only change (`{ lead: false }`) does not [CODE: backend].
 */
const withExternal = (external, { lead = true } = {}) => async (call, n, box, server) => {
  if (n === 1) box.lead = { ...box.lead, ...external(box.lead), version: box.lead.version + (lead ? 1 : 0) }
  return server(call)
}
const conflictBox = (page) => acqForm(page).getByTestId('acquisitions-conflict')

test('DealEditing guard: someone else changed the same field (ARV) while it was being edited: Save is refused, nothing sent, draft kept, accessible message', async () => {
  const { context, page, state } = await tagsApp(opsLead([], 5), { onLeadTag: withExternal(() => ({ arv: '255000.00' })) })
  await acq(page).getByRole('button', { name: 'Edit acquisitions' }).click()
  await acqInput(page, 'ARV').fill('260,000')
  await tagViaPicker(page, 'Motivated', '7')
  await acqForm(page).getByRole('button', { name: 'Save' }).click()
  await conflictBox(page).waitFor()
  assert.equal(await conflictBox(page).getAttribute('role'), 'alert')
  assert.match(await conflictBox(page).innerText(), /^This deal changed while you were editing\. Reload it before saving\./)
  await nap(300)
  assert.equal(state.dealEditCalls.length, 0, 'no PATCH was sent')
  assert.equal(await acqInput(page, 'ARV').inputValue(), '260,000', 'the draft is kept')
  await acqForm(page).getByRole('button', { name: 'Save' }).click()
  await nap(200)
  assert.equal(state.dealEditCalls.length, 0, 'a second Save is refused too')
  await context.close()
})

test('DealEditing guard: someone else changed another form field (Cash MAO) while ARV was edited: refused, their change is not overwritten; Reload, then a new session saves only ARV', async () => {
  const { context, page, state, box } = await tagsApp(opsLead([], 5), {
    onLeadTag: withExternal(() => ({ cash_mao: '170000.00' })),
    onDealEdit: async (call) => ({ status: 200, body: { ...box.lead, arv: call.body.arv ?? box.lead.arv, version: box.lead.version + 1 } }),
  })
  await acq(page).getByRole('button', { name: 'Edit acquisitions' }).click()
  await acqInput(page, 'ARV').fill('260,000')
  assert.equal(await acqInput(page, 'Cash MAO').inputValue(), '160000', 'the draft holds the old Cash MAO')
  await tagViaPicker(page, 'Motivated', '7')
  await acqForm(page).getByRole('button', { name: 'Save' }).click()
  await conflictBox(page).waitFor()
  await nap(200)
  assert.equal(state.dealEditCalls.length, 0, 'the old 160,000 was never sent over the new 170,000')

  const reads = state.leadCalls.length
  await conflictBox(page).getByRole('button', { name: 'Reload' }).click()
  await until(() => state.leadCalls.length === reads + 1, 'the lead read again')
  assert.equal(await acqForm(page).count(), 0, 'the session ended')
  assert.equal(await acq(page).locator('[data-lead-field="cash_mao"]').innerText(), '$170,000', 'their change is shown')

  await acq(page).getByRole('button', { name: 'Edit acquisitions' }).click()
  assert.equal(await acqInput(page, 'Cash MAO').inputValue(), '170000', 'the new session starts from the latest figures')
  await acqInput(page, 'ARV').fill('260,000')
  await acqForm(page).getByRole('button', { name: 'Save' }).click()
  await until(() => state.dealEditCalls.length === 1, 'saved')
  assert.deepEqual(state.dealEditCalls[0].body, { expected_version: 7, arv: '260000.00' })
  await until(async () => (await acqForm(page).count()) === 0, 'closed after the save')
  await context.close()
})

test('DealEditing guard: changes outside the form (Dispositions, temperature, tags) never block; several local edits are all sent with the latest version', async () => {
  const { context, page, state, box } = await tagsApp(opsLead([], 5), {
    onLeadTag: withExternal((lead) => ({ temperature: 'hot', current_deal: { ...lead.current_deal, buyer_price: '199000.00' } })),
    onDealEdit: async () => ({ status: 200, body: { ...box.lead, version: box.lead.version + 1 } }),
  })
  await acq(page).getByRole('button', { name: 'Edit acquisitions' }).click()
  await acqInput(page, 'ARV').fill('260,000')
  await acqInput(page, 'Last offer').fill('145000')
  await acqInput(page, 'Offer %').fill('62.5')
  await tagViaPicker(page, 'Probate', '7')
  await acqForm(page).getByRole('button', { name: 'Save' }).click()
  await until(() => state.dealEditCalls.length === 1, 'saved')
  assert.deepEqual(state.dealEditCalls[0].body, { expected_version: 7, last_offer: '145000.00', arv: '260000.00', offer_pct: '62.500' })
  assert.equal(await page.getByTestId('acquisitions-conflict').count(), 0)
  await context.close()
})

test('DealEditing guard: an expense write while Acquisitions is open (no form field changed) does not block the save', async () => {
  const { context, page, state, box } = await dealApp(eLead(xDeal()), async (_call, _n, b) => ({ status: 200, body: { ...b.lead, arv: '260000.00', version: b.lead.version + 1 } }), {
    // An expense write changes neither the lead's nor the deal's version [CODE: backend].
    onExpense: async () => {
      const d = box.lead.current_deal
      box.lead = { ...box.lead, current_deal: { ...d, expenses: [xp(1, 'rehab', 'Rehab', '100.00')], expenses_total: '100.00' } }
      return { status: 201, body: box.lead }
    },
  })
  await acq(page).getByRole('button', { name: 'Edit acquisitions' }).click()
  await acqInput(page, 'ARV').fill('260,000')
  await expensesBox(page).getByRole('button', { name: '+ Add' }).click()
  await expenseForm(page).getByLabel('Amount').fill('100')
  await expenseForm(page).getByRole('button', { name: 'Add expense' }).click()
  await until(async () => (await expenseRows(page)).length === 1, 'the expense answer replaced the lead')
  assert.equal(await leadVersion(page), '5', 'the lead version did not move')
  assert.equal(await acqInput(page, 'ARV').inputValue(), '260,000')
  await acqForm(page).getByRole('button', { name: 'Save' }).click()
  await until(() => state.dealEditCalls.length === 1, 'saved')
  assert.deepEqual(state.dealEditCalls[0].body, { expected_version: 5, arv: '260000.00' })
  await context.close()
})

test('DealEditing guard: Dispositions too: Buyer price changed by someone else meanwhile refuses the save; Cancel ends the session', async () => {
  const { context, page, state } = await tagsApp(opsLead([], 5), {
    onLeadTag: withExternal((lead) => ({ current_deal: { ...lead.current_deal, buyer_price: '201000.00', version: lead.current_deal.version + 1 } }), { lead: false }),
  })
  await dispo(page).getByRole('button', { name: 'Edit dispositions' }).click()
  await dispoForm(page).getByLabel('Revenue').fill('15000')
  await tagViaPicker(page, 'Motivated', '6')
  await dispoForm(page).getByRole('button', { name: 'Save' }).click()
  const box = dispoForm(page).getByTestId('dispositions-conflict')
  await box.waitFor()
  assert.equal(await box.getAttribute('role'), 'alert')
  await nap(200)
  assert.equal(state.dealEditCalls.length, 0)
  assert.equal(await dispoForm(page).getByLabel('Revenue').inputValue(), '15000', 'draft kept')
  await dispoForm(page).getByRole('button', { name: 'Cancel' }).click()
  assert.equal(await dispoForm(page).count(), 0)
  assert.equal(await page.getByTestId('dispositions-conflict').count(), 0, 'the message goes with the session')
  await context.close()
})
