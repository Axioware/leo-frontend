import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { seedSetupSteps } from '@/mocks/admin'
import type { SetupStep } from '@/types/admin'

interface SetupState {
  steps: SetupStep[]
  complete: (id: string) => void
  save: (id: string) => void
  resume: (id: string) => void
}

export const useSetupStore = create<SetupState>()(
  persist(
    (set) => ({
      steps: seedSetupSteps(),
      complete: (id) => set((s) => ({ steps: s.steps.map((x) => (x.id === id ? { ...x, done: true, saved: false } : x)) })),
      save: (id) => set((s) => ({ steps: s.steps.map((x) => (x.id === id ? { ...x, saved: true } : x)) })),
      resume: (id) => set((s) => ({ steps: s.steps.map((x) => (x.id === id ? { ...x, saved: false } : x)) })),
    }),
    { name: 'atlas.admin.v1.setup', version: 1 },
  ),
)
