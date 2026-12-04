import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { seedDirectory } from '@/mocks/records'
import { useBlastStore } from '@/stores/blast.store'
import type { Buyer } from '@/types/comms'
import type { DirectoryCategory, DirectoryContact } from '@/types/records'

const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 8)}`

interface DirectoryState {
  contacts: DirectoryContact[]
  add: (c: Omit<DirectoryContact, 'id' | 'rank' | 'deals' | 'closed' | 'buyBox'> & Partial<Pick<DirectoryContact, 'buyBox'>>) => string
  update: (id: string, p: Partial<DirectoryContact>) => void
  remove: (id: string) => void
  toggleFavorite: (id: string) => void
  clearAll: () => void
  clearBuyers: () => void
  reseed: () => void
}

export const useDirectoryStore = create<DirectoryState>()(
  persist(
    (set) => ({
      contacts: seedDirectory(),
      add: (c) => { const id = uid('dc'); set((s) => ({ contacts: [{ rank: 1, deals: 0, closed: 0, buyBox: { markets: c.city ? [c.city] : [], minPrice: 100000, maxPrice: 300000, types: ['flipper'], optedIn: true }, ...c, id }, ...s.contacts] })); return id },
      update: (id, p) => set((s) => ({ contacts: s.contacts.map((c) => (c.id === id ? { ...c, ...p } : c)) })),
      remove: (id) => set((s) => ({ contacts: s.contacts.filter((c) => c.id !== id) })),
      toggleFavorite: (id) => set((s) => ({ contacts: s.contacts.map((c) => (c.id === id ? { ...c, favorite: !c.favorite } : c)) })),
      clearAll: () => set({ contacts: [] }),
      clearBuyers: () => set((s) => ({ contacts: s.contacts.filter((c) => c.category !== 'buyers') })),
      reseed: () => set({ contacts: seedDirectory() }),
    }),
    { name: 'atlas.records.v1.directory', version: 1 },
  ),
)

export const fullName = (c: Pick<DirectoryContact, 'firstName' | 'lastName'>) => `${c.firstName} ${c.lastName}`.trim()
export const inCategory = (cs: DirectoryContact[], cat: DirectoryCategory) => cs.filter((c) => c.category === cat)

/** Buyer Blast's buyer list is derived from the Buyers category of the directory. */
export function toBlastBuyers(contacts: DirectoryContact[]): Buyer[] {
  return inCategory(contacts, 'buyers').map((c): Buyer => ({
    id: c.id, name: fullName(c) || c.company, company: c.company, phone: c.phone, email: c.email, type: (c.buyBox.types[0] as Buyer['type']) ?? 'flipper', markets: c.buyBox.markets, counties: c.county ? [c.county] : [],
    minPrice: c.buyBox.minPrice, maxPrice: c.buyBox.maxPrice, tags: c.tags, optedIn: c.buyBox.optedIn, lastBlastedAt: null, lastResponse: null, street: c.address, city: c.city, county: c.county, state: c.state,
  }))
}
let lastRef: DirectoryContact[] | null = null
const sync = (contacts: DirectoryContact[]) => {
  if (contacts === lastRef) return
  lastRef = contacts
  const prev = useBlastStore.getState().buyers
  const next = toBlastBuyers(contacts).map((b) => ({ ...b, lastBlastedAt: prev.find((p) => p.id === b.id)?.lastBlastedAt ?? null, lastResponse: prev.find((p) => p.id === b.id)?.lastResponse ?? null }))
  useBlastStore.setState({ buyers: next })
}
sync(useDirectoryStore.getState().contacts)
useDirectoryStore.subscribe((s) => sync(s.contacts))
