# Stage 4 notes: Inbox, Dialer, Buyer Blast, Softphone

Everything here is frontend-only and **simulated**. There is no telephony, email, SMS, WebRTC or microphone code, and no network requests. Demo mode chips show in the Dialer, Buyer Blast and Softphone headers.

## Routes
| Route | Page | Notes |
| --- | --- | --- |
| `/inbox` | `src/pages/InboxPage.tsx` | `?thread=:id` keeps selection; `?new=<phone>` opens/creates an unsaved thread (used by the softphone SMS button) |
| `/dialer` | `src/pages/DialerPage.tsx` | Tabs: Dial, Lists, History |
| `/buyer-blast` | `src/pages/BuyerBlastPage.tsx` | Tabs: Send a Blast, Responses, Templates, Follow-ups |

The softphone (`components/comms/Softphone.tsx`) and `CallInterface` are mounted once in `AppShell`; the header phone icon is `SoftphoneTrigger`.

## Stores (Zustand, persisted to localStorage)
- `comms.store` (`atlas.comms.v1`): `threads`, `events` (by thread id), `drafts`, `calls`, `voicemails`, `emails`, `savedFilters`, inbox UI state (`scope`, `tab`, `smart`, `search`, `sort`, `filters`), `activeCall`, `softphone`. "Sending" messages are persisted as "delivered".
- `dialer.store` (`atlas.dialer.v1`): `config`, `lists`, `sessions`; `live` (the running simulated session) is in memory only. Engine: `lib/dialer-engine.ts` (pure, seeded PRNG); preview buckets: `lib/dialer-preview.ts`.
- `blast.store` (`atlas.blast.v1`): `buyers`, `templates`, `followUps`, `campaigns`, `threads` (by `campaignId:buyerId`), `selectedCampaignId`.
Mock data lives in `src/mocks/comms/*`; types in `src/types/comms.ts`; merge fields in `src/lib/merge-fields.ts` (`renderMergeFields`, with self-checks).

## Simulated actions
- **Send (Inbox)**: appends an outgoing event as `Sending…`, flips to `Delivered ✓` after ~900 ms, bumps the thread, clears the draft, shows a "Simulated: …" toast.
- **Call (Inbox, Calls tab, softphone)**: opens `CallInterface` (Dialing → Ringing → Connected, local timer, no audio). Hang up appends a call event and a Recents entry.
- **Start dialing**: runs a seeded fake queue (Ringing → Answered / Voicemail / No answer) over 1-3 lines; stopping writes a History row and updates the stats in the page subtitle.
- **Send blast**: confirmation dialog, then creates a local campaign with seeded per-buyer statuses.
- Mic button: visual "Recording…" for 3 s only. Attachments, pop-out, transfer, add-call: toasts.

## [INFERRED] items (not observed in the reference)
Incoming bubble styling; Unsaved tab (narrows the Inbox list to numbers with no lead; the Inbox tab itself lists every thread); Mail tab (gate skipped, mock emails, "Mailbox connected (demo)"); "Send and mark done"; Voicemail tab in the softphone; add-call control; "Never dial tags" row; "Can't call" reasons list; dialer "Lists" table columns; blast populated states (deal picker, buyer table, campaign cards, responses table, response sheet, template/follow-up cards); mobile card layouts.

## Known simplifications
- Inbox threads link to existing CRM lead ids but keep their own display names.
- Follow-up steps are displayed ("Step 1 due in 4h") but nothing is scheduled; a buyer reply only changes the stored state.
- Dispositions/Buyer Blast threads in the Inbox are seeded but only reachable through the Filters → "Which side" option.
