import { create } from 'zustand'

/** Which stage the prev/next arrows on the lead page walk through (null = every column of the pipeline). Not persisted. */
export const useLeadNav = create<{ cycleStage: string | null; setCycleStage: (s: string | null) => void }>((set) => ({ cycleStage: null, setCycleStage: (cycleStage) => set({ cycleStage }) }))
