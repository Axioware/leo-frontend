import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { seedSops } from '@/mocks/records'
import type { Sop } from '@/types/records'

interface SopsState {
  connected: boolean
  sops: Sop[]
  connect: () => void
  disconnect: () => void
}

export const useSopsStore = create<SopsState>()(
  persist(
    (set) => ({ connected: false, sops: [], connect: () => set({ connected: true, sops: seedSops() }), disconnect: () => set({ connected: false, sops: [] }) }),
    { name: 'atlas.records.v1.sops', version: 1 },
  ),
)
