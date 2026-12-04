import { phaseNames, setupGroups } from '@/mocks/admin'
import type { SetupStep } from '@/types/admin'

export const countDone = (steps: SetupStep[]) => steps.filter((s) => s.done).length
export const phaseSummary = (steps: SetupStep[]) => [1, 2, 3].map((p) => { const ps = steps.filter((s) => s.phase === p); return { phase: p, name: phaseNames[p - 1], done: countDone(ps), total: ps.length } })
export const groupSummary = (steps: SetupStep[], groupId: string) => { const gs = steps.filter((s) => s.group === groupId); return { done: countDone(gs), total: gs.length } }
export const firstIncomplete = (steps: SetupStep[]) => steps.find((s) => !s.done) ?? null
export const groupById = (id: string) => setupGroups.find((g) => g.id === id)
