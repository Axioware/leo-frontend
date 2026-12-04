import { acqReps, dispoReps, people, personById } from '@/mocks/management/people'
import type { Dataset, Lead } from '@/mocks/management/types'
import type { DateRange } from '@/lib/date-ranges'
import { computeSets, emptyFilters, inRange } from '@/features/management/selectors/metrics'

export interface TeamActivityRow {
  repId: string
  name: string
  inbound: number
  dials: number
  talkSec: number
  speedMin: number | null
  voicemails: number
  texts: number
  offers: number
  contracts: number
}

export function selectTeamActivity(data: Dataset, range: DateRange): { rows: TeamActivityRow[]; hidden: number } {
  const f = emptyFilters(range)
  const all = [...acqReps, ...dispoReps].map((p) => {
    const days = data.activity.filter((a) => a.repId === p.id && inRange(a.date, range))
    const sum = (k: 'inbound' | 'dials' | 'talkSec' | 'voicemails' | 'texts') => days.reduce((s, a) => s + a[k], 0)
    const mine = data.leads.filter((l) => l.repId === p.id)
    const sets = computeSets(mine, f)
    const speeds = sets.newLeads.filter((l) => l.firstTouchMin != null)
    return {
      repId: p.id, name: p.name, inbound: sum('inbound'), dials: sum('dials'), talkSec: sum('talkSec'),
      speedMin: speeds.length ? speeds.reduce((s, l) => s + (l.firstTouchMin ?? 0), 0) / speeds.length : null,
      voicemails: sum('voicemails'), texts: sum('texts'), offers: sets.offers.length, contracts: sets.contracts.length,
    }
  })
  const active = all.filter((r) => r.dials + r.inbound + r.texts + r.offers + r.contracts > 0)
  return { rows: active.sort((a, b) => b.dials - a.dials), hidden: all.length - active.length }
}

export interface DistributionRow { repId: string; name: string; leads: number; share: number; expected: number }
export interface DistributionData { rotation: string; rows: DistributionRow[]; total: number }

export function selectDistribution(data: Dataset, range: DateRange, rotations: Record<string, string[]>): DistributionData[] {
  return Object.entries(rotations).map(([rotation, order]) => {
    const handed = data.leads.filter((l) => l.rotation === rotation && l.repId && inRange(l.createdAt, range))
    const rows = order.map((id) => {
      const n = handed.filter((l) => l.repId === id).length
      return { repId: id, name: personById(id)?.name ?? id, leads: n, share: handed.length ? n / handed.length : 0, expected: 1 / order.length }
    })
    return { rotation, rows, total: handed.length }
  })
}

export function selectDistributionLog(data: Dataset, range: DateRange): Lead[] {
  return data.leads.filter((l) => inRange(l.createdAt, range)).sort((a, b) => b.createdAt - a.createdAt).slice(0, 100)
}

export const allPeople = people
