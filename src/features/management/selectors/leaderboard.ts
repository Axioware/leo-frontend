import { escrowDeals, spendTotal } from '@/features/management/selectors/shared'
import { addMonths, format, isSameMonth, startOfMonth } from 'date-fns'
import { DEMO_NOW } from '@/mocks/now'
import { acqReps, dispoReps, people, personById, type Person } from '@/mocks/management/people'
import type { Dataset, Lead } from '@/mocks/management/types'
import { elapsedDays, targetScale, type DateRange } from '@/lib/date-ranges'
import { attributeFilter, computeSets, counts, filterSpend, sumFee, sumUnderMao, type Filters } from '@/features/management/selectors/metrics'

export type RoleFilter = string // 'everyone' | 'role:acq' | 'role:dispo' | 'role:tc' | 'role:manager' | 'person:<id>'

export const roleFilterOptions = (): { value: string; label: string }[] => [
  { value: 'everyone', label: 'Everyone' },
  { value: 'role:acq', label: 'Acquisitions' },
  { value: 'role:dispo', label: 'Dispositions' },
  { value: 'role:tc', label: 'Transaction Coordinator' },
  { value: 'role:manager', label: 'Manager' },
  ...people.map((p) => ({ value: `person:${p.id}`, label: p.name })),
]

export function boardsVisible(role: RoleFilter) {
  if (role === 'role:acq') return { acq: true, dispo: false }
  if (role === 'role:dispo') return { acq: false, dispo: true }
  if (role.startsWith('person:')) {
    const p = personById(role.slice(7))
    return { acq: p?.role === 'acq', dispo: p?.role === 'dispo' }
  }
  if (role === 'role:tc' || role === 'role:manager') return { acq: false, dispo: false }
  return { acq: true, dispo: true }
}

export interface AcqBoardRow { person: Person; leads: number; contracts: Lead[]; underMao: number; profit: number }
export interface DispoBoardRow { person: Person; inEscrow: number; profit: number; deals: Lead[] }

export type Pacing = 'on-pace' | 'behind' | 'ahead'

export function pacing(actual: number, target: number, range: DateRange): { status: Pacing; paceTarget: number } {
  const { elapsed, total } = elapsedDays(range)
  const paceTarget = target * (elapsed / total)
  const status: Pacing = Math.abs(actual - paceTarget) <= 0.5 ? 'on-pace' : actual < paceTarget ? 'behind' : 'ahead'
  return { status, paceTarget }
}

export interface LeaderboardData {
  contracts: number
  target: number
  pace: { status: Pacing; paceTarget: number }
  spend: number
  costPerContract: number | null
  netLeads: number
  grossLeads: number
  ltc: number | null
  inEscrow: { deals: number; fees: number }
  profit: { deals: number; fees: number }
  acq: AcqBoardRow[]
  dispo: DispoBoardRow[]
  pipeline: { thisMonth: number; nextMonth: number; projThis: number; projNext: number; novations: number; cash: number; monthLabel: string; nextLabel: string }
  visible: { acq: boolean; dispo: boolean }
}

export function selectLeaderboard(data: Dataset, f: Filters, role: RoleFilter, monthlyTarget: number, basis: 'net' | 'gross'): LeaderboardData {
  const roleRep = role.startsWith('person:') && personById(role.slice(7))?.role === 'acq' ? [role.slice(7)] : []
  const scoped: Filters = { ...f, reps: roleRep.length ? roleRep : f.reps }
  const leads = attributeFilter(data.leads, scoped)
  const sets = computeSets(leads, scoped)
  const spend = spendTotal(filterSpend(data.spend, scoped))
  const target = monthlyTarget * targetScale(f.range)
  const contracts = sets.contracts.length

  const acqPeople = roleRep.length ? acqReps.filter((r) => r.id === roleRep[0]) : acqReps
  const base = attributeFilter(data.leads, { ...f, reps: [] })
  const acq: AcqBoardRow[] = acqPeople
    .map((p) => {
      const mine = base.filter((l) => l.repId === p.id)
      const s = computeSets(mine, f)
      return { person: p, leads: s.newLeads.length, contracts: s.contracts, underMao: sumUnderMao(s.contracts), profit: sumFee(s.closed) }
    })
    .sort((a, b) => b.contracts.length - a.contracts.length || b.profit - a.profit)

  const dealLeads = attributeFilter(data.leads, { ...f, reps: [] }).filter((l) => l.deal)
  const dispoPeople = role.startsWith('person:') && personById(role.slice(7))?.role === 'dispo' ? dispoReps.filter((r) => r.id === role.slice(7)) : dispoReps
  const dispo: DispoBoardRow[] = dispoPeople
    .map((p) => {
      const mine = dealLeads.filter((l) => l.deal!.dispoRepId === p.id)
      const closed = mine.filter((l) => counts(l, l.deal!.closedAt, f))
      return { person: p, inEscrow: sumFee(mine.filter((l) => l.deal!.status === 'escrow')), profit: sumFee(closed), deals: closed }
    })
    .sort((a, b) => b.profit - a.profit)

  const next = addMonths(startOfMonth(DEMO_NOW), 1)
  const inMonth = (t: number, d: Date) => isSameMonth(new Date(t), d)
  const escrowLeads = escrowDeals(dealLeads)
  const closedThisMonth = dealLeads.filter((l) => l.deal!.closedAt && inMonth(l.deal!.closedAt, DEMO_NOW))
  const thisMonth = sumFee(escrowLeads.filter((l) => inMonth(l.deal!.closeDate, DEMO_NOW)))
  const nextMonth = sumFee(escrowLeads.filter((l) => inMonth(l.deal!.closeDate, next)))

  return {
    contracts, target,
    pace: pacing(contracts, target, f.range),
    spend,
    costPerContract: contracts ? spend / contracts : null,
    netLeads: sets.net.length,
    grossLeads: sets.newLeads.length,
    ltc: contracts ? (basis === 'net' ? sets.net.length : sets.newLeads.length) / contracts : null,
    inEscrow: { deals: escrowLeads.length, fees: sumFee(escrowLeads) },
    profit: { deals: sets.closed.length, fees: sumFee(sets.closed) },
    acq, dispo,
    pipeline: {
      thisMonth, nextMonth, projThis: thisMonth + sumFee(closedThisMonth), projNext: nextMonth,
      novations: dealLeads.filter((l) => l.deal!.dealType === 'Novation' && ['escrow', 'under-contract', 'stuck'].includes(l.deal!.status)).length,
      cash: dealLeads.filter((l) => l.deal!.dealType === 'Cash' && ['escrow', 'under-contract', 'stuck'].includes(l.deal!.status)).length,
      monthLabel: format(DEMO_NOW, 'MMMM'), nextLabel: format(next, 'MMMM'),
    },
    visible: boardsVisible(role),
  }
}
