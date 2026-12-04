import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { demoNow } from '@/mocks/now'
import { defaultDialerConfig, seedLists, seedSessions } from '@/mocks/comms'
import { CURRENT_COMMS_USER } from '@/mocks/comms/lines'
import { applyOutcome, nextDial, startLive, tickLive, type LeadInfo } from '@/lib/dialer-engine'
import type { DialOutcome, DialerConfig, DialerList, DialerSession, LiveSession } from '@/types/comms'

const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 8)}`

interface DialerState {
  config: DialerConfig
  lists: DialerList[]
  sessions: DialerSession[]
  live: LiveSession | null
  setConfig: (p: Partial<DialerConfig>) => void
  saveList: (name: string, summary: string) => string
  updateList: (id: string, p: Partial<DialerList>) => void
  deleteList: (id: string) => void
  loadList: (id: string) => void
  start: (queue: string[], listName: string) => void
  tick: (info: (id: string) => LeadInfo, lineIds: string[]) => void
  outcome: (o: DialOutcome) => void
  next: () => void
  setLiveNotes: (n: string) => void
  pause: (paused: boolean) => void
  stop: () => void
}

export const useDialerStore = create<DialerState>()(
  persist(
    (set, get) => ({
      config: defaultDialerConfig, lists: seedLists, sessions: seedSessions, live: null,
      setConfig: (p) => set((s) => ({ config: { ...s.config, ...p } })),
      saveList: (name, summary) => {
        const c = get().config
        const id = uid('list')
        const l: DialerList = { id, name, board: c.board ?? 'active', stages: c.stages, tags: c.tags, order: c.order, lastUsed: null, summary }
        set((s) => ({ lists: [...s.lists, l], config: { ...s.config, listId: id } }))
        return id
      },
      updateList: (id, p) => set((s) => ({ lists: s.lists.map((l) => (l.id === id ? { ...l, ...p } : l)) })),
      deleteList: (id) => set((s) => ({ lists: s.lists.filter((l) => l.id !== id), config: s.config.listId === id ? { ...s.config, listId: null } : s.config })),
      loadList: (id) => {
        const l = get().lists.find((x) => x.id === id)
        if (l) set((s) => ({ config: { ...s.config, listId: id, board: l.board, stages: l.stages, tags: l.tags, order: l.order }, lists: s.lists.map((x) => (x.id === id ? { ...x, lastUsed: demoNow() } : x)) }))
      },
      start: (queue, listName) => set((s) => ({ live: startLive(queue, s.config, listName, demoNow()) })),
      tick: (info, lineIds) => set((s) => (s.live ? { live: tickLive(s.live, info, lineIds) } : s)),
      outcome: (o) => set((s) => (s.live ? { live: applyOutcome(s.live, o) } : s)),
      next: () => set((s) => (s.live ? { live: nextDial(s.live) } : s)),
      setLiveNotes: (notes) => set((s) => (s.live ? { live: { ...s.live, notes } } : s)),
      pause: (paused) => set((s) => (s.live ? { live: { ...s.live, status: paused ? 'paused' : 'running' } } : s)),
      stop: () => {
        const l = get().live
        if (!l) return
        const rec: DialerSession = { id: uid('sess'), at: l.startedAt, repId: CURRENT_COMMS_USER, list: l.listName, lines: l.linesAtOnce, dials: l.dials, conversations: l.conversations, voicemails: l.voicemails, talkSec: l.talkSec, outcomes: l.outcomes }
        set((s) => ({ sessions: [rec, ...s.sessions], live: null }))
      },
    }),
    { name: 'atlas.dialer.v1', version: 1, partialize: (s) => ({ config: s.config, lists: s.lists, sessions: s.sessions }) },
  ),
)
