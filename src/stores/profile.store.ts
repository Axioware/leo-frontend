import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface ProfileState {
  info: { name: string; email: string; photo: string | null }
  card: { cardName: string; title: string; company: string; department: string; phones: string[]; emails: string[]; includeLogin: boolean }
  availability: { own: boolean; days: Record<string, { open: string; close: string; on: boolean }>; tz: string; length: string; remindDay: boolean; remindHour: boolean }
  line: { cell: string; greeting: string }
  accounts: { id: string; email: string; provider: string }[]
  emailAvailable: boolean
  twoFactor: boolean
  signature: string
  density: 'comfortable' | 'compact'
  signedOut: boolean
  referrals: { id: string; name: string; status: string }[]
  patch: (p: Partial<Omit<ProfileState, 'patch'>>) => void
}
const days = Object.fromEntries(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => [d, { open: '09:00', close: '17:00', on: d !== 'Sat' && d !== 'Sun' }]))

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      info: { name: 'Alex Morgan', email: 'alex@example.invalid', photo: null },
      card: { cardName: 'Alex Morgan', title: 'Acquisitions Manager', company: 'Atlas Homes', department: 'Acquisitions', phones: ['(555) 010-0100'], emails: [], includeLogin: true },
      availability: { own: false, days, tz: 'workspace', length: 'default', remindDay: true, remindHour: true },
      line: { cell: '', greeting: 'Default' }, accounts: [{ id: 'ac1', email: 'demo.user@example.invalid', provider: 'Outlook' }], emailAvailable: true, twoFactor: false,
      signature: 'Alex Morgan<br>Atlas Homes<br>(555) 010-0100', density: 'comfortable', signedOut: false, referrals: [{ id: 'r1', name: 'Casey Whitlock', status: 'Signed up' }, { id: 'r2', name: 'Jules Everett', status: 'Invited' }],
      patch: (p) => set(p),
    }),
    { name: 'atlas.admin.v1.profile', version: 1 },
  ),
)
