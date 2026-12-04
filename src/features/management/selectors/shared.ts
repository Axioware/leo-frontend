import { bucketOf } from '@/lib/tasks'
import { sumFee } from '@/features/management/selectors/metrics'
import type { Lead, SpendRow } from '@/mocks/management/types'
import type { TaskRecord } from '@/types/records'

/**
 * One definition each for the three numbers that appear on several pages
 * (Leaderboard, My KPIs, Reports, Tasks), so they cannot drift apart.
 */
export const escrowDeals = (leads: Lead[]): Lead[] => leads.filter((l) => l.deal?.status === 'escrow')

export function escrowTotals(leads: Lead[]) {
  const deals = escrowDeals(leads)
  return { deals, count: deals.length, fees: sumFee(deals), revenue: deals.reduce((s, l) => s + l.askingPrice, 0) }
}

export const spendTotal = (rows: SpendRow[]): number => rows.reduce((s, r) => s + r.spend, 0)

export const overdueTaskCount = (tasks: TaskRecord[]): number => tasks.filter((t) => bucketOf(t) === 'overdue').length
