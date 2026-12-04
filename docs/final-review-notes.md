# Final review notes

Frontend only. No backend, no real auth, no external requests. Completed modules were not re-initialised.

## 1. Routes
- Every sidebar, header, account-menu, notifications and command-palette link resolves to a real page. No "will be built in a later stage" wording remains (the shared `PlaceholderPage` fallback now says "is empty").
- `/settings` (hub → `/settings/business`), `business`, `website`, `team`, `channels`, `pipeline`, `phone-numbers`, `connections`, `compliance`, `billing`, `support`, `refer` (→ `/profile?s=refer`), `notifications`, `ai`, `/profile` (`?s=availability|line|refer|connections`) were built in Stage 6 and are verified here.
- New `/help` page (User Manual, searchable, local articles in `src/mocks/help/articles.ts`).
- Redirects: `/kpis → /my-kpis`, `/leo-chat → /atlas-chat`.
- New real 404 page (`pages/NotFound.tsx`) with a "Back to Leaderboard" link.
- Header Calendar icon is now a small week view with a link to Tasks (was a "coming later" popover).
- Leftover "later stage" toasts replaced with real behaviour: Dial this board → `/dialer`; Contract settings → `/settings/pipeline?s=contracts`; report "Open the lead" → matching CRM lead (`lib/openLead.ts`) or Acquisitions with a "Simulated" toast; Goals/Detailed copy rewritten.
- **Test:** `npm run test:routes` (`tests/routes.test.mjs`, node:test + `playwright-core`, needs Chrome). Builds, serves `dist`, visits every path in the nav config plus profile/settings/help paths, asserts a title, no placeholder wording, no console errors, the redirects, the 404 and the account-menu links. 35/35 pass.
- Fixed a duplicate `<main>` landmark on Inbox (inner one is now a `section`).

## 2. Data consistency
- December contracts: `mocks/management/decemberContracts.ts` promotes 7 late-November leads to contracts signed Dec 1–2 (3 already in escrow). The old "no contracts in December" cutoff was removed. Leaderboard, My KPIs and Reports all read the same dataset, so they agree.
- One shared selector module, `features/management/selectors/shared.ts`: `escrowTotals`, `spendTotal`, `overdueTaskCount`. Leaderboard and My KPIs use it for escrow and spend; the Reports morning report now counts overdue tasks from the real Tasks store (was a fake "780 + n").
- "Lead → contract" shows "—" instead of a nonsense `1:0` when a range has more contracts than net leads.
- Blank "Caller" leads/calls now have placeholder names (555-01xx phones); every `@example.com` is now `@example.invalid`.

## 3. Layout and style
- Tokens already match the spec in `index.css` (paper, surface, line, ink, muted, accent = `brand-strong`, gold, danger, success).
- Leaderboard H1: it already used the shared `text-page-title` class (30px) like every other page; verified equal at all widths, so no change was needed.
- Sidebar: expanded by default from 1024px and pushes content (`marginLeft`); below 1024px it is an overlay drawer.
- Tab strips (11 places): shared `tabScrollRef` (`lib/tabScroll.ts`) + CSS in `index.css` make every `role="tablist"` scroll horizontally, hide the scrollbar, fade clipped edges and keep the selected tab in view.
- Skeletons: the management query no longer fakes a 250ms delay (data is computed synchronously with `initialData`), and the notifications popover no longer fakes a 400ms load, so skeletons only show for real loading.
- Leaderboard no longer overflows horizontally at 360px (grid columns use `minmax(0, …)`).

## 4. Interactions
Audited every `<button>`, menu item and link for a handler. Four had none and now act: Standard-mode radio, Ask Atlas "Expand", drip stats "N not sent" (each toasts "Simulated: …"), plus the items listed under Routes.

## 5. Quality gates
- `tsc -b` and `npm run build` pass.
- Route test: 35/35, zero console errors.
- Width sweep at 360, 804, 1024 and 1280px over 27 routes: no console errors and no horizontal overflow after the Leaderboard fix.
