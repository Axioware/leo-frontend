import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { pipelines } from '@/mocks/crm/pipelines'

export type BoardId = 'acq' | 'dispo'
export type SortId = 'newest' | 'temp' | 'open' | 'touch' | 'updated' | 'task'
export type GroupId = 'none' | 'owner' | 'vendor' | 'stage' | 'temperature' | 'dealType'

export interface BoardPrefs {
  view: 'board' | 'table'
  cardFields: string[]
  columns: string[]
  sort: SortId
  pinnedSort: SortId | null
  group: GroupId
  pinnedGroup: GroupId | null
  pipelineOrder: string[]
  columnOverrides: Record<string, { name?: string; color?: string }>
  ucFolded: boolean
}

export const defaultCardFields = ['sellerName', 'phone', 'open', 'afterHours', 'temperature', 'listingTags', 'moneyLine', 'scheduledClose', 'nextTask', 'activity', 'botCampaign', 'people', 'created', 'cameFrom', 'timeInColumn', 'tags', 'dealTypeLabel', 'vendor']
export const defaultColumns: Record<BoardId, string[]> = {
  acq: ['name', 'property', 'dealScore', 'stage', 'open', 'zestimate', 'asking', 'lastOffer', 'mao', 'nextTask', 'activity', 'botCampaign', 'vendor', 'acqRep', 'inStage', 'created', 'tags'],
  dispo: ['name', 'property', 'dispoRep', 'stage', 'nextTask', 'contractPrice', 'buyer', 'closes', 'projFee', 'dealType', 'inStage', 'created', 'revenue', 'profit'],
}

const base = (board: BoardId): BoardPrefs => ({
  view: 'board', cardFields: defaultCardFields, columns: defaultColumns[board], sort: 'newest', pinnedSort: null,
  group: board === 'dispo' ? 'dealType' : 'none', pinnedGroup: null,
  pipelineOrder: pipelines.filter((p) => p.board === board).map((p) => p.id), columnOverrides: {}, ucFolded: false,
})

interface PrefsState {
  boards: Record<BoardId, BoardPrefs>
  leadCardOrder: string[]
  setPrefs: (board: BoardId, patch: Partial<BoardPrefs>) => void
  setColumnOverride: (board: BoardId, stageId: string, patch: { name?: string; color?: string }) => void
  setLeadCardOrder: (order: string[]) => void
}

export const useBoardPrefs = create<PrefsState>()(
  persist(
    (set) => ({
      boards: { acq: base('acq'), dispo: base('dispo') },
      leadCardOrder: [],
      setPrefs: (board, patch) => set((s) => ({ boards: { ...s.boards, [board]: { ...s.boards[board], ...patch } } })),
      setColumnOverride: (board, stageId, patch) =>
        set((s) => ({ boards: { ...s.boards, [board]: { ...s.boards[board], columnOverrides: { ...s.boards[board].columnOverrides, [stageId]: { ...s.boards[board].columnOverrides[stageId], ...patch } } } } })),
      setLeadCardOrder: (leadCardOrder) => set({ leadCardOrder }),
    }),
    { name: 'board-prefs', version: 1 },
  ),
)
