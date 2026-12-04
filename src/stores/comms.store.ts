import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { demoNow } from '@/mocks/now'
import { CURRENT_COMMS_USER, defaultSavedFilters, seedCalls, seedEmails, seedThreads, seedVoicemails } from '@/mocks/comms'
import { samePhone } from '@/lib/phone'
import type {
  ActiveCall, CallOutcome, CallRecord, EmailThread, InboxScope, InboxSort, InboxTab, SavedThreadFilter, Thread, ThreadFilterState, TimelineEvent, VoicemailRecord,
} from '@/types/comms'

export interface Draft { channel: 'text' | 'email'; text: string; subject: string }
export type SoftphoneTab = 'recents' | 'contacts' | 'keypad' | 'voicemail'
const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 9)}`

export const defaultThreadFilters: ThreadFilterState = { side: 'acquisitions', rep: null, team: null, role: null, created: 'any', savedId: null }

interface CommsState {
  threads: Thread[]
  events: Record<string, TimelineEvent[]>
  drafts: Record<string, Draft>
  calls: CallRecord[]
  voicemails: VoicemailRecord[]
  emails: EmailThread[]
  savedFilters: SavedThreadFilter[]
  filters: ThreadFilterState
  scope: InboxScope
  tab: InboxTab
  smart: boolean
  search: string
  sort: InboxSort
  activeCall: ActiveCall | null
  softphone: { open: boolean; tab: SoftphoneTab; number: string; recentsScope: 'mine' | 'team' }

  setScope: (s: InboxScope) => void
  setTab: (t: InboxTab) => void
  setSmart: (b: boolean) => void
  setSearch: (s: string) => void
  setSort: (s: InboxSort) => void
  setFilters: (f: Partial<ThreadFilterState>) => void
  resetFilters: () => void
  saveFilter: (name: string, shared: boolean, criteria: SavedThreadFilter['criteria']) => void
  markRead: (id: string) => void
  toggleStar: (id: string) => void
  setArchived: (id: string, archived: boolean) => void
  assign: (id: string, userId: string | null) => void
  setProperty: (id: string, idx: number) => void
  setLine: (id: string, lineId: string) => void
  editContact: (id: string, patch: { contactName: string; phone: string; email: string }) => void
  blockThread: (id: string) => void
  setDraft: (id: string, d: Partial<Draft>) => void
  sendMessage: (id: string, m: { channel: 'text' | 'email'; body: string; subject?: string; scheduled?: boolean }) => void
  retryMessage: (threadId: string, eventId: string) => void
  ensureThread: (phone: string) => string
  startCall: (c: Omit<ActiveCall, 'id'>) => void
  endCall: (seconds: number, outcome: CallOutcome, notes: string) => void
  setSoftphone: (p: Partial<CommsState['softphone']>) => void
  markVoicemailRead: (id: string) => void
}

const seed = seedThreads()
const timers = new Set<ReturnType<typeof setTimeout>>()

export const useCommsStore = create<CommsState>()(
  persist(
    (set, get) => {
      const patchThread = (id: string, fn: (t: Thread) => Partial<Thread>) => set((s) => ({ threads: s.threads.map((t) => (t.id === id ? { ...t, ...fn(t) } : t)) }))
      const append = (threadId: string, ev: TimelineEvent) => {
        set((s) => ({ events: { ...s.events, [threadId]: [...(s.events[threadId] ?? []), ev] } }))
        patchThread(threadId, () => ({ lastEventAt: ev.at }))
      }
      const flip = (threadId: string, eventId: string, status: 'delivered' | 'failed') =>
        set((s) => ({ events: { ...s.events, [threadId]: (s.events[threadId] ?? []).map((e) => (e.id === eventId && e.kind === 'text' ? { ...e, status } : e)) } }))
      return {
        threads: seed.threads, events: seed.events, drafts: {}, calls: seedCalls, voicemails: seedVoicemails, emails: seedEmails, savedFilters: defaultSavedFilters,
        filters: defaultThreadFilters, scope: 'team', tab: 'inbox', smart: false, search: '', sort: 'newest', activeCall: null,
        softphone: { open: false, tab: 'keypad', number: '', recentsScope: 'mine' },

        setScope: (scope) => set({ scope }), setTab: (tab) => set({ tab }), setSmart: (smart) => set({ smart }), setSearch: (search) => set({ search }), setSort: (sort) => set({ sort }),
        setFilters: (f) => set((s) => ({ filters: { ...s.filters, ...f } })), resetFilters: () => set({ filters: defaultThreadFilters }),
        saveFilter: (name, shared, criteria) => set((s) => ({ savedFilters: [...s.savedFilters, { id: uid('sf'), name, shared, criteria }] })),
        markRead: (id) => patchThread(id, () => ({ unread: 0 })),
        toggleStar: (id) => patchThread(id, (t) => ({ starred: !t.starred })),
        setArchived: (id, archived) => patchThread(id, () => ({ archived })),
        assign: (id, assigneeId) => patchThread(id, () => ({ assigneeId })),
        setProperty: (id, propertyIdx) => patchThread(id, () => ({ propertyIdx })),
        setLine: (id, lineId) => patchThread(id, () => ({ lineId })),
        editContact: (id, p) => patchThread(id, () => ({ contactName: p.contactName, phone: p.phone, email: p.email || undefined })),
        blockThread: (id) => patchThread(id, () => ({ blocked: true })),
        setDraft: (id, d) => set((s) => ({ drafts: { ...s.drafts, [id]: { ...({ channel: 'text', text: '', subject: '' } as Draft), ...s.drafts[id], ...d } } })),
        sendMessage: (id, m) => {
          const eventId = uid('ev')
          const at = demoNow()
          const ev: TimelineEvent = m.channel === 'text'
            ? { id: eventId, threadId: id, kind: 'text', at, byId: CURRENT_COMMS_USER, direction: 'out', body: m.body, status: 'sending', auto: false, scheduled: m.scheduled }
            : { id: eventId, threadId: id, kind: 'email', at, byId: CURRENT_COMMS_USER, direction: 'out', subject: m.subject ?? '', body: m.body, from: 'team@atlas-homes.example', to: get().threads.find((t) => t.id === id)?.email ?? '' }
          append(id, ev)
          set((s) => ({ drafts: { ...s.drafts, [id]: { channel: m.channel, text: '', subject: '' } } }))
          if (m.channel === 'text') {
            const t = setTimeout(() => { flip(id, eventId, 'delivered'); timers.delete(t) }, 900)
            timers.add(t)
          }
        },
        retryMessage: (threadId, eventId) => {
          set((s) => ({ events: { ...s.events, [threadId]: s.events[threadId].map((e) => (e.id === eventId && e.kind === 'text' ? { ...e, status: 'sending' as const } : e)) } }))
          const t = setTimeout(() => { flip(threadId, eventId, 'delivered'); timers.delete(t) }, 900)
          timers.add(t)
        },
        ensureThread: (phone) => {
          const found = get().threads.find((t) => samePhone(t.phone, phone))
          if (found) return found.id
          const id = uid('th')
          const t: Thread = { id, leadId: null, contactName: phone, phone, isSaved: false, assigneeId: CURRENT_COMMS_USER, lineId: 'line-blake', pipeline: '—', stage: '—', leadAgeDays: 0, temperature: 'normal', side: 'acquisitions', starred: false, archived: false, blocked: false, unread: 0, lastEventAt: demoNow(), addresses: [], propertyIdx: 0 }
          set((s) => ({ threads: [t, ...s.threads], events: { ...s.events, [id]: [] } }))
          return id
        },
        startCall: (c) => { if (!get().activeCall) set({ activeCall: { ...c, id: uid('call') } }) },
        endCall: (seconds, outcome, notes) => {
          const c = get().activeCall
          if (!c) return
          const at = demoNow()
          const threadId = c.threadId ?? get().threads.find((t) => samePhone(t.phone, c.phone))?.id ?? null
          const rec: CallRecord = { id: uid('cr'), name: c.name, phone: c.phone, direction: 'out', outcome, durationSec: seconds, at, byId: CURRENT_COMMS_USER, leadId: c.leadId, threadId, note: notes || 'Simulated call' }
          set((s) => ({ calls: [rec, ...s.calls], activeCall: null }))
          if (threadId) append(threadId, { id: uid('ev'), threadId, kind: 'call', at, byId: CURRENT_COMMS_USER, direction: 'out', durationSec: seconds, outcome, hasRecording: false })
        },
        setSoftphone: (p) => set((s) => ({ softphone: { ...s.softphone, ...p } })),
        markVoicemailRead: (id) => set((s) => ({ voicemails: s.voicemails.map((v) => (v.id === id ? { ...v, unread: false } : v)) })),
      }
    },
    {
      name: 'atlas.comms.v1', version: 1,
      partialize: (s) => ({
        threads: s.threads, drafts: s.drafts, calls: s.calls, voicemails: s.voicemails, savedFilters: s.savedFilters,
        events: Object.fromEntries(Object.entries(s.events).map(([k, v]) => [k, v.map((e) => (e.kind === 'text' && e.status === 'sending' ? { ...e, status: 'delivered' as const } : e))])),
      }),
    },
  ),
)
