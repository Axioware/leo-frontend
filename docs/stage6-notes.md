# Stage 6 notes — Administration area

Frontend only. Nothing leaves the browser: no network requests, no providers, no real secrets.
Every page shows the **Demo mode** badge; outside-world actions toast `Simulated: … Nothing was sent/changed.`

## Routes
| Route | Page |
|---|---|
| `/automations` → `/automations/:tab` | `pages/admin/AutomationsPage.tsx` (templates, drips, pipelines, lead-filtering, webhooks, webforms, api-keys; `?s=` subsections) |
| `/setup` | `pages/admin/SetupPage.tsx` |
| `/settings` → `/settings/business` | `pages/admin/SettingsPage.tsx` (tabs: business, website, team, channels "Pipelines", pipeline "Deals", phone-numbers "Phone System", connections, compliance, billing, support; `?s=` sub-nav) |
| `/settings/support` | same page, `forceTab="support"` (sidebar item) |
| `/settings/ai` | `AiSettingsPage.tsx` (`?s=bot|notes|reviews|morning|settings`) |
| `/settings/notifications` | `NotificationsPage.tsx` |
| `/profile` | `ProfilePage.tsx` (`?s=you|availability|line|refer|connections`) |
| `/settings/refer` | redirects to `/profile?s=refer` |

## Stores (persisted, `atlas.admin.v1.*`)
`automations`, `team` (members, teams, invites, distribution, numbers, a2p, blocked, plan, credit, payments, tickets),
`settings` (business, hours, links, website, vendors, tags, dealLists, calc, contracts, provider, optOuts, imports, wording),
`ai` (aiEnabled, bots, notesMode, reviews, morning, modelId, spendCap), `setup`, `profile`, `notifications`.
Mock seeds live in `src/mocks/admin/*`. Fake data only: 555-01xx phones, `.invalid` URLs/emails, 192.0.2.x IPs, EIN `00-0000000`, keys like `atl_sk_demo_XXXX`.

## Cross-feature effects
- Phone numbers edit mutates the Stage 4 `lines` list (dialer/softphone) via `syncCommsLines`.
- Message templates saved in Automations are also saved to the blast store.
- Boards & Stages renames write `useBoardPrefs.setColumnOverride`; Additional Details writes `crm.store.addFieldDef`.
- Billing plan changes update `seatLimit()`; the Team tab shows the seat-limit banner when full.
- AI master switch off dims AI pages and disables the Atlas Chat composer.
- Presentation mode / theme live in the UI store; density in the profile store.

## Simulated actions
Invite send, member removal, number buy/release, A2P submit, plan switch/cancel, add credit, support tickets, connections,
2FA, password change (never stored), webhooks/API keys (fake, masked, rotate regenerates a fake), Sign out.

## [INFERRED] items (implemented modestly)
- Stage automations "Also moved here by" rows: only an "Atlas's own" chip line.
- Reporting Metrics stored locally; Stage 2 reports unchanged.
- Call Flows (BETA) is a read-only preview; Voicemail and Calls-at-once are local.
- Website tab: simple per-section forms, no site is built.
- Compliance → Automated Messaging toggles are local-only.
- Inbox "/" picker still uses the built-in template constant.
- Signature editor uses `contentEditable` with a tag-allowlist sanitizer.
