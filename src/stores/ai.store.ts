import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { seedBots, seedReviews } from '@/mocks/admin'
import type { Bot, Review } from '@/types/admin'

interface AiState {
  aiEnabled: boolean
  bots: Bot[]
  notesMode: 'semi' | 'auto' | 'manual'
  reviews: Review[]
  morning: { on: boolean; time: string }
  modelId: string
  spendCap: number
  patch: (p: Partial<Omit<AiState, 'patch'>>) => void
}

export const useAiStore = create<AiState>()(
  persist(
    (set) => ({ aiEnabled: true, bots: seedBots(), notesMode: 'semi', reviews: seedReviews(), morning: { on: true, time: '08:00' }, modelId: 'm1', spendCap: 150, patch: (p) => set(p) }),
    { name: 'atlas.admin.v1.ai', version: 1 },
  ),
)
