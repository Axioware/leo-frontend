import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface GoalDef {
  key: string
  label: string
  group: string
  unit: string
  /** Lower is better (lead -> contract ratios). */
  lowerBetter?: boolean
  ratio?: boolean
}

export const goalDefs: GoalDef[] = [
  { key: 'ltcNet', label: 'Net lead → contract', group: 'Lead → contract', unit: 'leads per contract · lower is better', lowerBetter: true, ratio: true },
  { key: 'ltcGross', label: 'Gross lead → contract', group: 'Lead → contract', unit: 'leads per contract · lower is better', lowerBetter: true, ratio: true },
  { key: 'contacts', label: 'Contact Made', group: 'Pipeline', unit: 'a month' },
  { key: 'qualified', label: 'Qualified', group: 'Pipeline', unit: 'a month' },
  { key: 'appointments', label: 'Appointment Set', group: 'Pipeline', unit: 'a month' },
  { key: 'offers', label: 'Offers', group: 'Output', unit: 'a month' },
  { key: 'contracts', label: 'Contracts', group: 'Output', unit: 'a month' },
  { key: 'calls', label: 'Calls', group: 'Activity', unit: 'a month' },
  { key: 'talkMinutes', label: 'Talk time (minutes)', group: 'Activity', unit: 'a month' },
]

/** goals[key].everyone is the team default; goals[key].perRep overrides for a rep. */
export interface GoalValue {
  everyone: number | null
  perRep: Record<string, number | null>
}
export type GoalsMap = Record<string, GoalValue>

const defaults = (): GoalsMap => ({
  ltcNet: { everyone: 20, perRep: {} },
  contracts: { everyone: 6, perRep: {} },
})

interface GoalsState {
  goals: GoalsMap
  setGoals: (goals: GoalsMap) => void
  setTeamTarget: (key: string, value: number) => void
  reset: () => void
}

export const useGoalsStore = create<GoalsState>()(
  persist(
    (set) => ({
      goals: defaults(),
      setGoals: (goals) => set({ goals }),
      setTeamTarget: (key, value) =>
        set((s) => ({ goals: { ...s.goals, [key]: { everyone: value, perRep: s.goals[key]?.perRep ?? {} } } })),
      reset: () => set({ goals: defaults() }),
    }),
    { name: 'goals-store' },
  ),
)

/** Resolves a goal for a rep (rep override, else team default, else null). */
export function resolveGoal(goals: GoalsMap, key: string, repId?: string | null): number | null {
  const g = goals[key]
  if (!g) return null
  if (repId && g.perRep[repId] != null) return g.perRep[repId]
  return g.everyone
}
