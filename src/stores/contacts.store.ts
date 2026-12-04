import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { demoNow } from '@/mocks/now'
import { seedContactFilters, seedExtraContacts } from '@/mocks/records'
import type { ContactList, ContactOverride, ExtraContact, SavedContactFilter } from '@/types/records'

const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 8)}`

interface ContactsState {
  overrides: Record<string, ContactOverride>
  extras: ExtraContact[]
  savedFilters: SavedContactFilter[]
  lists: ContactList[]
  patch: (id: string, p: ContactOverride) => void
  patchMany: (ids: string[], p: ContactOverride) => void
  addExtra: (c: Omit<ExtraContact, 'id' | 'createdAt' | 'archived'>) => string
  saveFilter: (name: string, shared: boolean, criteria: SavedContactFilter['criteria']) => void
  saveList: (name: string, search: string, status: string | null) => void
}

export const useContactsStore = create<ContactsState>()(
  persist(
    (set) => ({
      overrides: {}, extras: seedExtraContacts(), savedFilters: seedContactFilters, lists: [],
      patch: (id, p) => set((s) => ({ overrides: { ...s.overrides, [id]: { ...s.overrides[id], ...p } } })),
      patchMany: (ids, p) => set((s) => ({ overrides: { ...s.overrides, ...Object.fromEntries(ids.map((id) => [id, { ...s.overrides[id], ...p }])) } })),
      addExtra: (c) => { const id = uid('xc'); set((s) => ({ extras: [{ ...c, id, createdAt: demoNow(), archived: false }, ...s.extras] })); return id },
      saveFilter: (name, shared, criteria) => set((s) => ({ savedFilters: [...s.savedFilters, { id: uid('cf'), name, shared, criteria }] })),
      saveList: (name, search, status) => set((s) => ({ lists: [...s.lists, { id: uid('cl'), name, search, status }] })),
    }),
    { name: 'atlas.records.v1.contacts', version: 1 },
  ),
)
