// Visits every path in the nav config (plus header, account-menu and redirect targets) in a real browser.
// Run: npm run test:routes   (builds, serves dist with `vite preview`, needs Google Chrome installed)
import { spawn } from 'node:child_process'
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { allNavItems } from '../src/config/nav.config.ts'

const PORT = 4188
const BASE = `http://localhost:${PORT}`
let server, browser

const extra = ['/profile', '/profile?s=availability', '/profile?s=line', '/profile?s=refer', '/profile?s=connections', '/settings', '/settings/notifications', '/help', '/automations/templates']
const redirects = { '/kpis': '/my-kpis', '/leo-chat': '/atlas-chat', '/settings/refer': '/profile', '/settings': '/settings/business' }
const paths = [...new Set([...allNavItems.map((i) => i.to), ...extra])]

before(async () => {
  server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true })
  for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE)).ok) break } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 500)) }
  browser = await chromium.launch({ channel: 'chrome' })
})
after(async () => { await browser?.close(); if (server) process.kill(-server.pid) })

async function visit(path) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  await page.goto(BASE + path, { waitUntil: 'networkidle' })
  const h1 = (await page.locator('h1').first().textContent({ timeout: 5000 }).catch(() => null)) ?? ''
  const body = await page.locator('#content').innerText()
  const url = new URL(page.url())
  await page.close()
  return { h1, body, errors, final: url.pathname + url.search }
}

for (const path of paths) {
  test(`route ${path} renders a real page`, async () => {
    const r = await visit(path)
    assert.ok(r.h1.trim(), 'has a page title')
    assert.doesNotMatch(r.h1, /not found/i)
    assert.doesNotMatch(r.body, /later stage|will be built/i)
    assert.deepEqual(r.errors, [])
  })
}

for (const [from, to] of Object.entries(redirects)) {
  test(`redirect ${from} -> ${to}`, async () => {
    const r = await visit(from)
    assert.ok(r.final.startsWith(to), `landed on ${r.final}`)
  })
}

test('unknown path shows the 404 page with a link home', async () => {
  const page = await browser.newPage()
  await page.goto(`${BASE}/definitely-not-a-page`, { waitUntil: 'networkidle' })
  assert.match(await page.locator('h1').first().textContent(), /not found/i)
  await page.getByRole('link', { name: /back to leaderboard/i }).click()
  assert.equal(new URL(page.url()).pathname, '/leaderboard')
  await page.close()
})

test('account menu links resolve', async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  for (const [item, path] of [[/profile settings/i, '/profile'], [/system settings/i, '/settings/business']]) {
    await page.goto(`${BASE}/leaderboard`, { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: /account|alex/i }).first().click()
    await page.getByRole('menuitem', { name: item }).click()
    await page.waitForURL((u) => u.pathname.startsWith(path))
  }
  await page.close()
})

test('demo mode: the existing lead detail still renders, and a board card still opens it', async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await page.goto(`${BASE}/leads/ld_0001`, { waitUntil: 'networkidle' })
  await page.getByRole('tablist', { name: 'Lead sections' }).waitFor()
  for (const name of [/^Deal$/, /^Conversation$/, /^Tools/]) assert.equal(await page.getByRole('tab', { name }).count(), 1) // Tools may carry a task badge
  assert.doesNotMatch(await page.locator('#content').innerText(), /isn't connected yet/)

  await page.goto(`${BASE}/pipeline`, { waitUntil: 'networkidle' })
  await page.locator('[aria-roledescription="sortable"] h3').first().click() // the address, clear of the card's own buttons
  await page.waitForURL((u) => u.pathname.startsWith('/leads/ld_'))
  await page.getByRole('tablist', { name: 'Lead sections' }).waitFor()
  await page.close()
})

test('demo mode (D2.4b-1): the demo lead header keeps its own tag picker; the API "Tags on this deal" control is not there', async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await page.goto(`${BASE}/leads/ld_0001`, { waitUntil: 'networkidle' })
  await page.getByRole('tablist', { name: 'Lead sections' }).waitFor()
  assert.equal(await page.getByTestId('lead-tags-control').count(), 0)
  assert.equal(await page.getByRole('button', { name: 'Tags on this deal' }).count(), 0)
  assert.equal(await page.getByRole('button', { name: /^Tag$/ }).count(), 1, 'the demo "+ Tag" popover trigger')
  await page.close()
})

test('demo mode: a board card still moves locally with the store, a Moved toast and Undo; no API requests', async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const remote = []
  page.on('request', (req) => { if (!req.url().startsWith(BASE)) remote.push(`${req.method()} ${req.url()}`) })
  await page.goto(`${BASE}/pipeline`, { waitUntil: 'networkidle' })
  const card = page.locator('[role="list"] section [aria-roledescription="sortable"]').first()
  await card.waitFor()
  const before = await page.evaluate(() => localStorage.getItem('crm-store'))
  const from = await card.boundingBox()
  const to = await page.locator('[role="list"] section').nth(1).boundingBox()
  await page.mouse.move(from.x + from.width / 2, from.y + 15)
  await page.mouse.down()
  await page.mouse.move(from.x + from.width / 2 + 12, from.y + 15, { steps: 3 })
  await page.mouse.move(to.x + to.width / 2, to.y + 80, { steps: 15 })
  await page.mouse.up()
  const toast = page.locator('div.fixed[aria-live="polite"]')
  await toast.getByText(/^Moved to /).waitFor()
  assert.equal(await toast.getByRole('button', { name: 'Undo' }).count(), 1, 'the demo move keeps its Undo')
  await page.waitForTimeout(400) // the persisted store writes after the move
  assert.notEqual(await page.evaluate(() => localStorage.getItem('crm-store')), before, 'the move went through the local demo store')
  assert.deepEqual(remote, [], 'demo mode never calls an API')
  await page.close()
})
