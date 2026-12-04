import { escrowTotals } from '@/features/management/selectors/shared'
import { differenceInCalendarDays, endOfDay, endOfMonth, endOfQuarter, startOfDay, startOfMonth, startOfQuarter, subDays } from 'date-fns'
import { DEMO_NOW } from '@/mocks/now'
import { acqReps } from '@/mocks/management/people'
import type { Dataset } from '@/mocks/management/types'
import { rangeDays, type DateRange } from '@/lib/date-ranges'
import { resolveGoal, type GoalsMap } from '@/stores/goals.store'
import { attributeFilter, computeSets, emptyFilters, sumFee, type Filters } from '@/features/management/selectors/metrics'
import { pacing, type Pacing } from '@/features/management/selectors/leaderboard'

export type Band = 'Elite' | 'Great' | 'Good' | 'OK' | 'Poor' | 'Bad' | 'None'

/** Net leads per contract bands around a goal; offsets reuse the 1:20 observations (−7, −3, 0, +3, +7). */
export function ltcBand(ratio: number | null, goal: number): Band {
  if (ratio == null) return 'None'
  if (ratio < goal - 7) return 'Elite'
  if (ratio < goal - 3) return 'Great'
  if (ratio <= goal) return 'Good'
  if (ratio <= goal + 3) return 'OK'
  if (ratio <= goal + 7) return 'Poor'
  return 'Bad'
}

export const bandColor: Record<Band, string> = {
  Elite: '#22c55e', Great: '#4ade80', Good: '#a3e635', OK: '#f59e0b', Poor: '#f97316', Bad: '#dc2626', None: '#dc2626',
}

export interface LtcGauge { netLeads: number; contracts: number; ratio: number | null; band: Band; goal: number; fill: number }

export interface PacingCard { actual: number; goal: number; status: Pacing; paceTarget: number; day: number; days: number }

export interface KpiData {
  repId: string
  gauge30: LtcGauge
  gaugeWeek: LtcGauge
  funnel: { label: string; value: number; info: string; caption?: string }[]
  month: PacingCard
  quarter: PacingCard
  balances: { dealsInEscrow: number; inEscrow: number; revenueInEscrow: number }
  closed: { count: number; previous: number; deltaPct: number | null }
  profit: number
  revenue: number
  activity: { firstTouchMin: number | null; leadsMeasured: number; calls: number; dials: number; talkSec: number; avgTalkSec: number; voicemails: number; texts: number; emails: number }
  place: { percentile: number; rank: number; of: number } | null
  contractsInRange: number
}

const gauge = (netLeads: number, contracts: number, goal: number): LtcGauge => {
  const ratio = contracts ? netLeads / contracts : null
  return { netLeads, contracts, ratio, band: ltcBand(ratio, goal), goal, fill: ratio == null ? 0 : Math.max(0.05, Math.min(1, 1 - ratio / (goal * 2))) }
}

export function selectKpis(data: Dataset, range: DateRange, repId: string, goals: GoalsMap): KpiData {
  const f: Filters = { ...emptyFilters(range), reps: [repId] }
  const mine = attributeFilter(data.leads, f)
  const sets = computeSets(mine, f)
  const ltcGoal = resolveGoal(goals, 'ltcNet', repId) ?? 20
  const seats = acqReps.length
  const ownGoal = goals.contracts?.perRep[repId]
  const monthlyGoal = ownGoal ?? (goals.contracts?.everyone ?? 6) / seats

  const win = (start: Date, end: Date) => computeSets(mine, { ...f, range: { start, end } })
  const w30 = win(subDays(startOfDay(DEMO_NOW), 29), endOfDay(DEMO_NOW))
  const wWeek = win(subDays(startOfDay(DEMO_NOW), DEMO_NOW.getDay()), endOfDay(DEMO_NOW))
  const monthRange = { start: startOfMonth(DEMO_NOW), end: endOfMonth(DEMO_NOW) }
  const qRange = { start: startOfQuarter(DEMO_NOW), end: endOfQuarter(DEMO_NOW) }
  const monthSets = win(monthRange.start, monthRange.end)
  const qSets = win(qRange.start, qRange.end)
  const card = (actual: number, goal: number, r: DateRange): PacingCard => {
    const p = pacing(actual, goal, r)
    return { actual, goal, ...p, day: differenceInCalendarDays(DEMO_NOW, r.start) + 1, days: rangeDays(r) }
  }

  const escrow = escrowTotals(mine)
  const prevLen = rangeDays(range)
  const prev = win(subDays(range.start, prevLen), subDays(range.start, 1))
  const prevCount = prev.closed.length
  const days = data.activity.filter((a) => a.repId === repId && a.date >= range.start.getTime() && a.date <= range.end.getTime())
  const sum = (k: 'calls' | 'dials' | 'talkSec' | 'voicemails' | 'texts' | 'emails') => days.reduce((s, a) => s + a[k], 0)
  const measured = sets.contacted.filter((l) => l.firstTouchMin != null)

  // Team place: inverse percentile of contracts in range among acquisitions reps.
  const counts = acqReps.map((r) => ({ id: r.id, c: computeSets(attributeFilter(data.leads, { ...f, reps: [r.id] }), f).contracts.length }))
  const sorted = [...counts].sort((a, b) => b.c - a.c)
  const rank = sorted.findIndex((x) => x.id === repId) + 1
  const myContracts = sets.contracts.length

  return {
    repId,
    gauge30: gauge(w30.net.length, w30.contracts.length, ltcGoal),
    gaugeWeek: gauge(wWeek.net.length, wWeek.contracts.length, ltcGoal),
    funnel: [
      { label: 'New leads', value: sets.newLeads.length, info: 'Every lead assigned to this person in the range.' },
      { label: 'Net leads', value: sets.net.length, info: 'New leads minus excluded ones (spam, wrong numbers, duplicates).' },
      { label: 'Contact Made', value: sets.contacted.length, info: 'Leads where a real conversation happened.', caption: `${sets.net.length ? Math.round((sets.contacted.length / sets.net.length) * 100) : 0}% of net leads` },
      { label: 'Qualified', value: sets.qualified.length, info: 'Leads confirmed as motivated sellers.', caption: `${sets.contacted.length ? Math.round((sets.qualified.length / sets.contacted.length) * 100) : 0}% of contact made` },
      { label: 'Offers', value: sets.offers.length, info: 'Offers presented to sellers.', caption: `${sets.qualified.length ? Math.round((sets.offers.length / sets.qualified.length) * 100) : 0}% of qualified` },
      { label: 'Contracts', value: sets.contracts.length, info: 'Signed purchase contracts.' },
    ],
    month: card(monthSets.contracts.length, monthlyGoal, monthRange),
    quarter: card(qSets.contracts.length, monthlyGoal * 3, qRange),
    balances: { dealsInEscrow: escrow.count, inEscrow: escrow.fees, revenueInEscrow: escrow.revenue },
    closed: { count: sets.closed.length, previous: prevCount, deltaPct: prevCount ? (sets.closed.length - prevCount) / prevCount : null },
    profit: sumFee(sets.closed),
    revenue: sets.closed.reduce((s, l) => s + l.askingPrice, 0),
    activity: {
      firstTouchMin: measured.length ? measured.reduce((s, l) => s + (l.firstTouchMin ?? 0), 0) / measured.length : null,
      leadsMeasured: measured.length, calls: sum('calls'), dials: sum('dials'), talkSec: sum('talkSec'),
      avgTalkSec: sum('calls') ? sum('talkSec') / sum('calls') : 0, voicemails: sum('voicemails'), texts: sum('texts'), emails: sum('emails'),
    },
    place: myContracts > 0 ? { percentile: rank / counts.length, rank, of: counts.length } : null,
    contractsInRange: myContracts,
  }
}
