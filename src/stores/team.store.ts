import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { lines } from '@/mocks/comms/lines'
import { plans, seedDistribution, seedInvites, seedMembers, seedNumbers, seedPayments, seedTeams, seedTickets } from '@/mocks/admin'
import type { Distribution, Invite, Member, PhoneNumber, Plan, TeamGroup, Ticket } from '@/types/admin'

const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 8)}`

/** Keeps the Stage 4 dialer/softphone line list in step with the Phone System numbers. */
export function syncCommsLines(numbers: PhoneNumber[]) {
  lines.splice(0, lines.length, ...numbers.filter((n) => n.group !== 'parked').map((n) => ({ id: n.id, label: n.label, number: n.number, kind: (n.group === 'bot' ? 'bot' : n.group === 'vendor' ? 'vendor' : 'personal') as 'bot' | 'vendor' | 'personal' })))
}

interface TeamState {
  members: Member[]; teams: TeamGroup[]; invites: Invite[]; distribution: Distribution
  numbers: PhoneNumber[]; a2p: 'not-started' | 'submitted'; blocked: string[]
  planId: Plan['id']; yearly: boolean; cancelled: boolean; credit: { balance: number; threshold: number; amount: number }; payments: { id: string; at: number; kind: string; desc: string; amount: number }[]
  tickets: Ticket[]
  patchMember: (id: string, p: Partial<Member>) => void
  removeMember: (id: string) => void
  addInvite: (i: Omit<Invite, 'id' | 'sentAt' | 'link'>) => void
  removeInvite: (id: string) => void
  setTeams: (t: TeamGroup[]) => void
  setDistribution: (d: Partial<Distribution>) => void
  setNumbers: (n: PhoneNumber[]) => void
  set: (p: Partial<Pick<TeamState, 'a2p' | 'blocked' | 'planId' | 'yearly' | 'cancelled' | 'credit'>>) => void
  addTicket: (t: Omit<Ticket, 'id' | 'at' | 'status'>) => void
}

export const seatLimit = (planId: Plan['id']) => plans.find((p) => p.id === planId)!.seats

export const useTeamStore = create<TeamState>()(
  persist(
    (set) => ({
      members: seedMembers(), teams: seedTeams(), invites: seedInvites(), distribution: seedDistribution(), numbers: seedNumbers(), a2p: 'not-started', blocked: ['(555) 010-0990'],
      planId: 'pro', yearly: false, cancelled: false, credit: { balance: 42.5, threshold: 20, amount: 50 }, payments: seedPayments(), tickets: seedTickets(),
      patchMember: (id, p) => set((s) => ({ members: s.members.map((m) => (m.id === id ? { ...m, ...p } : m)) })),
      removeMember: (id) => set((s) => ({ members: s.members.filter((m) => m.id !== id) })),
      addInvite: (i) => set((s) => ({ invites: [...s.invites, { ...i, id: uid('iv'), sentAt: Date.now(), link: `https://demo.invalid/invite/DEMO-${Math.random().toString(36).slice(2, 7).toUpperCase()}` }] })),
      removeInvite: (id) => set((s) => ({ invites: s.invites.filter((i) => i.id !== id) })),
      setTeams: (teams) => set({ teams }),
      setDistribution: (d) => set((s) => ({ distribution: { ...s.distribution, ...d } })),
      setNumbers: (numbers) => { syncCommsLines(numbers); set({ numbers }) },
      set: (p) => set(p),
      addTicket: (t) => set((s) => ({ tickets: [{ ...t, id: uid('tk'), at: Date.now(), status: 'open' }, ...s.tickets] })),
    }),
    { name: 'atlas.admin.v1.team', version: 1, onRehydrateStorage: () => (s) => { if (s) syncCommsLines(s.numbers) } },
  ),
)
