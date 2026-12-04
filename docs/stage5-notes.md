# Stage 5 notes: Contracts, Tasks, Seller Contacts, Dispo Database, Atlas Chat, SOPs

Everything is frontend-only and **simulated**: no e-sign provider, calendar/Drive integration, email/SMS, AI API or PDF service. Pages show the "Demo mode" chip and simulated actions toast "Simulated: …".

## Routes
`/contracts`, `/contracts/templates/:id` (`new` creates a blank template), `/tasks`, `/contacts`, `/database`, `/atlas-chat` (the nav now points here; `/leo-chat` redirects), `/sops`, `/sops/:id`.

## Stores (Zustand, persisted under `atlas.records.v1.*`)
- `contracts.store`: `folders`, `templates` (fields, signers, flags), `documents` (signers, audit, values).
- `tasks.store`: `tasks` (type, repeat, priority, source), `alerts`, `appointments`, `mutedAlertTypes`. Tasks are seeded separately from `crm.store` lead tasks (they only share lead ids), so completing a task here does not change a lead's own task list.
- `contacts.store`: `overrides` (inline edits by lead id), `extras` (contacts with no deal), saved filters, lists. The table joins `crm.store` leads with these.
- `directory.store`: all directory contacts. Its Buyers category feeds `blast.store.buyers` (subscribed), so clearing buyers there shows Buyer Blast's empty state.
- `chat.store`: chats and messages; `sops.store`: `connected` + the SOP list.
Shared UI: `components/data-table`, `components/forms`, `components/calendar`. Mocks: `src/mocks/records/*`.

## Simulated behavior
- Contracts: the PDF picker validates type/size and keeps only the file name and a fake page count; "Reading your contract…" takes 1.5 s and loads a fake detected-field set. Sending creates a local "Out for signature" document. Resend, void and download are toasts/local state.
- Tasks: recurring tasks spawn the next occurrence on completion; reminders due before the demo "now" appear as alerts at seed time.
- Contacts import wizard (9 steps) adds fake leads to `crm.store`; the file is never read.
- Chat: keyword rules in `mocks/records/chatAnswers.ts`, word-by-word streaming with Stop; numbers come from the same selectors as the reports.
- SOPs: "Connect" is a 1 s spinner that loads the demo library.

## [INFERRED] items
Template status "Needs review"; extra contract kinds; field-mapping panel and preview pins; Sent contracts tab; task priority and filters; optional lead link in the composer; day-click presets the due date; Block Time dialog and appointment details step; contact detail sheet; directory card view, buy box and deal history; Unknown-tab assignment; chat per-message actions, search and tools menu; SOP category chips, "Used by Atlas" dot, find bar and prev/next; "Never dial" style placeholder rows are not used here.
