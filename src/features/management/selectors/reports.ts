import { DEMO_NOW } from '@/mocks/now'
import { acqReps, personById } from '@/mocks/management/people'
import { vendors } from '@/mocks/management/channels'
import type { Dataset, Lead } from '@/mocks/management/types'
import { elapsedDays, type DateRange } from '@/lib/date-ranges'
import { resolveGoal, type GoalsMap } from '@/stores/goals.store'
import {
  attributeFilter, buildPeriodRows, buildRows, computeSets, filterSpend, inRange, safeDiv, sumFee, sumSets,
  type Filters, type Granularity, type MetricRow,
} from '@/features/management/selectors/metrics'
import { addDays, addWeeks, differenceInCalendarDays, endOfWeek, format, startOfWeek } from 'date-fns'

const DAY = 86_400_000

/* ----------------------------- Overview ----------------------------- */
export interface OverviewData {
  morning: { untouched: number; overdueTasks: number; waiting: number; appointments: number; yesterday: number; summary: string }
  funnel: { label: string; value: number; info: string }[]
  spend: number
  roas: number | null
  ltc: { net: number | null; gross: number | null }
  strip: { activeReps: number; netPerRep: number | null; sentToSign: number | null }
  sold: { profit: number; avg: number | null; deals: number }
  closed: { profit: number; revenue: number; avg: number | null; deals: number }
  escrow: { profit: number; revenue: number; pending: number }
  projected: { label: string; value: number }[]
  dispoStrip: { signedToClose: number | null; activeCash: number; novationsWaiting: number; novationsMarket: number }
}

export function selectOverview(data: Dataset, f: Filters): OverviewData {
  const leads = attributeFilter(data.leads, f)
  const s = computeSets(leads, f)
  const spend = filterSpend(data.spend, f).reduce((a, r) => a + r.spend, 0)
  const yesterday = DEMO_NOW.getTime() - DAY
  const activeReps = new Set(s.net.map((l) => l.repId).filter(Boolean)).size
  const deals = leads.filter((l) => l.deal)
  const live = deals.filter((l) => ['escrow', 'under-contract', 'stuck'].includes(l.deal!.status))
  const thisWeek = startOfWeek(DEMO_NOW)
  const projWeek = (a: Date, b: Date) => sumFee(live.filter((l) => l.deal!.closeDate >= a.getTime() && l.deal!.closeDate <= b.getTime()))
  const nextWeekStart = addWeeks(thisWeek, 1)
  const monthRange = (m: number) => projWeek(new Date(2026, m, 1), new Date(2026, m + 1, 0, 23, 59))
  const closedSets = s.closed
  return {
    morning: {
      untouched: leads.filter((l) => !l.contactedAt && !l.excluded && l.createdAt > yesterday - 2 * DAY).length,
      overdueTasks: 780 + (leads.length % 7),
      waiting: leads.filter((l) => l.stage === 'Responding').length + 3,
      appointments: 0,
      yesterday: leads.filter((l) => l.createdAt >= yesterday - DAY && l.createdAt < yesterday).length,
      summary: 'Lead flow is steady and most new leads were touched within the first hour. A handful of tasks are overdue and a few sellers are waiting on a reply — clear those first. Two deals are close to their closing dates; confirm title and funding today.',
    },
    funnel: [
      { label: 'New leads', value: s.newLeads.length, info: 'Every lead that arrived in the period.' },
      { label: 'Net leads', value: s.net.length, info: 'New leads minus excluded ones.' },
      { label: 'Excluded', value: s.excluded.length, info: 'Spam, duplicates, wrong numbers and out-of-area leads.' },
      { label: 'Offers', value: s.offers.length, info: 'Offers presented in the period.' },
      { label: 'Contracts sent', value: s.sent.length, info: 'Contracts sent for signature.' },
      { label: 'Contracts', value: s.contracts.length, info: 'Contracts signed by the seller.' },
    ],
    spend,
    roas: spend ? sumFee(closedSets) / spend : null,
    ltc: { net: safeDiv(s.net.length, s.contracts.length), gross: safeDiv(s.newLeads.length, s.contracts.length) },
    strip: { activeReps, netPerRep: safeDiv(s.net.length, activeReps), sentToSign: safeDiv(s.contracts.length, s.sent.length) },
    sold: { profit: sumFee(s.contracts), avg: safeDiv(sumFee(s.contracts), s.contracts.length), deals: s.contracts.length },
    closed: { profit: sumFee(closedSets), revenue: closedSets.reduce((a, l) => a + l.askingPrice, 0), avg: safeDiv(sumFee(closedSets), closedSets.length), deals: closedSets.length },
    escrow: { profit: sumFee(s.escrow), revenue: s.escrow.reduce((a, l) => a + l.askingPrice, 0), pending: s.escrow.length },
    projected: [
      { label: 'Next week', value: projWeek(nextWeekStart, endOfWeek(nextWeekStart)) },
      { label: format(DEMO_NOW, 'MMMM'), value: monthRange(DEMO_NOW.getMonth()) },
      { label: format(new Date(2027, 0, 1), 'MMMM'), value: projWeek(new Date(2027, 0, 1), new Date(2027, 0, 31, 23, 59)) },
    ],
    dispoStrip: {
      signedToClose: safeDiv(s.closed.length, s.contracts.length),
      activeCash: live.filter((l) => l.deal!.dealType === 'Cash').length,
      novationsWaiting: live.filter((l) => l.deal!.dealType === 'Novation' && l.deal!.stage !== 'Marketing / On Market').length,
      novationsMarket: live.filter((l) => l.deal!.dealType === 'Novation' && l.deal!.stage === 'Marketing / On Market').length,
    },
  }
}

/* ----------------------------- Trends ----------------------------- */
export const trendMetrics: { key: string; label: string; kind: 'count' | 'money'; get: (r: MetricRow) => number }[] = [
  { key: 'netLeads', label: 'Net leads', kind: 'count', get: (r) => r.sets.net.length },
  { key: 'newLeads', label: 'New leads', kind: 'count', get: (r) => r.sets.newLeads.length },
  { key: 'offers', label: 'Offers', kind: 'count', get: (r) => r.sets.offers.length },
  { key: 'contracts', label: 'Contracts', kind: 'count', get: (r) => r.sets.contracts.length },
  { key: 'costPerLead', label: 'Cost / lead', kind: 'money', get: (r) => (r.sets.newLeads.length ? r.spend / r.sets.newLeads.length : 0) },
  { key: 'costPerContract', label: 'Cost / contract', kind: 'money', get: (r) => (r.sets.contracts.length ? r.spend / r.sets.contracts.length : 0) },
  { key: 'profit', label: 'Profit', kind: 'money', get: (r) => sumFee(r.sets.closed) },
  { key: 'spend', label: 'Spend', kind: 'money', get: (r) => r.spend },
]

/* ----------------------------- Pipeline ----------------------------- */
export interface PipelineData {
  cohort: { label: string; value: number }[]
  board: { stage: string; live: number; share: number; avgAge: number; oldest: number }[]
  died: { label: string; value: number }[]
  cancelled: { label: string; value: number }[]
  cold: { label: string; value: number }[]
  timeInStage: { label: string; value: number }[]
  timeInPipeline: { label: string; value: number }[]
}

const tally = (items: (string | null)[]) => {
  const m = new Map<string, number>()
  for (const i of items) if (i) m.set(i, (m.get(i) ?? 0) + 1)
  return [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
}
const bucketize = (values: number[], edges: number[], unit: string) =>
  edges.map((e, i) => {
    const lo = i === 0 ? 0 : edges[i - 1]
    return { label: i === edges.length - 1 ? `${lo}+ ${unit}` : `${lo}-${e} ${unit}`, value: values.filter((v) => v >= lo && (i === edges.length - 1 || v < e)).length }
  })

export function selectPipeline(data: Dataset, f: Filters): PipelineData {
  const leads = attributeFilter(data.leads, f)
  const s = computeSets(leads, f)
  const cohort = leads.filter((l) => inRange(l.createdAt, f.range))
  const live = leads.filter((l) => !['Dead', 'Not Selling', 'Sold'].includes(l.stage))
  const byStage = new Map<string, Lead[]>()
  for (const l of live) byStage.set(l.stage, [...(byStage.get(l.stage) ?? []), l])
  const now = DEMO_NOW.getTime()
  return {
    cohort: [
      { label: 'Leads', value: cohort.length },
      { label: 'Contacted', value: cohort.filter((l) => l.contactedAt).length },
      { label: 'Comped / offer ready', value: cohort.filter((l) => l.qualifiedAt).length },
      { label: 'Offer made', value: cohort.filter((l) => l.offerAt).length },
      { label: 'Under contract', value: cohort.filter((l) => l.contractAt).length },
      { label: 'Closed', value: cohort.filter((l) => l.deal?.closedAt).length },
    ],
    board: [...byStage.entries()].map(([stage, ls]) => ({
      stage, live: ls.length, share: ls.length / Math.max(1, live.length),
      avgAge: ls.reduce((a, l) => a + (now - l.createdAt) / DAY, 0) / ls.length, oldest: Math.max(...ls.map((l) => (now - l.createdAt) / DAY)),
    })).sort((a, b) => b.live - a.live),
    died: tally(leads.map((l) => l.deathReason)),
    cancelled: tally(leads.map((l) => l.deal?.cancelReason ?? null)),
    cold: tally(leads.map((l) => l.coldReason)),
    timeInStage: bucketize(live.map((l) => (now - (l.sentAt ?? l.offerAt ?? l.qualifiedAt ?? l.contactedAt ?? l.createdAt)) / DAY), [3, 7, 14, 30, 60, 90], 'days'),
    timeInPipeline: bucketize(s.contracts.map((l) => (l.contractAt! - l.createdAt) / DAY), [3, 7, 14, 30, 60], 'days'),
  }
}

/* ----------------------------- Locations ----------------------------- */
export interface LocationRow { name: string; leads: number; contracts: number; profit: number }
export function selectLocations(data: Dataset, f: Filters): { states: LocationRow[]; cities: (LocationRow & { state: string })[]; insights: { title: string; value: string }[] } {
  const leads = attributeFilter(data.leads, f).filter((l) => inRange(l.createdAt, f.range))
  const group = (keyOf: (l: Lead) => string) => {
    const m = new Map<string, Lead[]>()
    for (const l of leads) m.set(keyOf(l), [...(m.get(keyOf(l)) ?? []), l])
    return [...m.entries()].map(([name, ls]) => ({ name, leads: ls.length, contracts: ls.filter((l) => l.contractAt).length, profit: sumFee(ls.filter((l) => l.deal?.closedAt)) })).sort((a, b) => b.leads - a.leads)
  }
  const states = group((l) => l.state)
  const cities = group((l) => `${l.city}|${l.state}`).map((c) => ({ ...c, name: c.name.split('|')[0], state: c.name.split('|')[1] }))
  const best = [...states].sort((a, b) => b.contracts - a.contracts)[0]
  const bestRate = [...states].filter((x) => x.leads >= 5).sort((a, b) => b.contracts / b.leads - a.contracts / a.leads)[0]
  return {
    states, cities,
    insights: [
      { title: 'Most leads', value: states[0] ? `${states[0].name} · ${states[0].leads} leads` : '—' },
      { title: 'Most contracts', value: best ? `${best.name} · ${best.contracts} contracts` : '—' },
      { title: 'Best conversion', value: bestRate ? `${bestRate.name} · 1:${Math.round(bestRate.leads / Math.max(1, bestRate.contracts))}` : '—' },
      { title: 'Markets', value: `${cities.length} cities in ${states.length} states` },
    ],
  }
}

/* ----------------------------- Leads ----------------------------- */
export const selectLeads = (data: Dataset, f: Filters): Lead[] =>
  attributeFilter(data.leads, f).filter((l) => inRange(l.createdAt, f.range)).sort((a, b) => b.createdAt - a.createdAt)

/* ----------------------------- Stages ----------------------------- */
export function selectStageLeads(data: Dataset, createdRange: DateRange | null, rep: string[]): Lead[] {
  return data.leads.filter((l) => (!createdRange || inRange(l.createdAt, createdRange)) && (!rep.length || (l.repId && rep.includes(l.repId))))
}

/* ----------------------------- Deals ----------------------------- */
export type DealSort = 'closing' | 'stage' | 'dispo' | 'price'
export interface DealGroup { type: string; leads: Lead[] }

export function selectDeals(data: Dataset, sort: DealSort, asc: boolean, whose: string[]): DealGroup[] {
  const active = data.leads.filter((l) => l.deal && ['under-contract', 'escrow', 'stuck'].includes(l.deal.status) && (!whose.length || whose.includes(l.deal.dispoRepId) || (l.repId && whose.includes(l.repId))))
  const cmp: Record<DealSort, (a: Lead, b: Lead) => number> = {
    closing: (a, b) => a.deal!.closeDate - b.deal!.closeDate,
    stage: (a, b) => a.deal!.stage.localeCompare(b.deal!.stage),
    dispo: (a, b) => (personById(a.deal!.dispoRepId)?.name ?? '').localeCompare(personById(b.deal!.dispoRepId)?.name ?? ''),
    price: (a, b) => a.askingPrice - b.askingPrice,
  }
  const sorted = [...active].sort((a, b) => (asc ? 1 : -1) * cmp[sort](a, b))
  const groups = new Map<string, Lead[]>()
  for (const l of sorted) {
    const t = l.deal!.dealType ?? 'No deal type'
    groups.set(t, [...(groups.get(t) ?? []), l])
  }
  return [...groups.entries()].map(([type, leads]) => ({ type, leads })).sort((a, b) => b.leads.length - a.leads.length)
}

export const dayDelta = (closeDate: number) => differenceInCalendarDays(new Date(closeDate), DEMO_NOW)

/* ----------------------------- Marketing ----------------------------- */
export interface MarketingData {
  accounts: number
  spend: number
  webForms: number
  platformForms: number
  callText: number
  leads: number
  costPerLead: number | null
  platformCostPerLead: number | null
  costPerOffer: number | null
  profit: number
  roas: number
  contactRate: number | null
  offerRate: number | null
  contractsPerLead: number | null
  costPerContract: number | null
  leadRate: number | null
  platform: { impressions: number; clicks: number; ctr: number | null; spend: number; cpm: number | null; conversions: number; convRate: number | null; perConv: number | null }
  campaigns: { name: string; platform: string; spend: number; leads: number; contracts: number; costPerContract: number | null }[]
}

export function selectMarketing(data: Dataset, f: Filters, scope: string): MarketingData {
  const scoped: Filters = scope === 'all' ? f : { ...f, channels: [scope], vendors: [] }
  const leads = attributeFilter(data.leads, scoped)
  const s = computeSets(leads, scoped)
  const sp = filterSpend(data.spend, scoped)
  const spend = sp.reduce((a, r) => a + r.spend, 0)
  const sum = (k: 'impressions' | 'clicks' | 'conversions') => sp.reduce((a, r) => a + r[k], 0)
  const webForms = s.newLeads.filter((l) => l.cameInBy === 'Web form').length
  const profit = sumFee(s.closed)
  const accounts = new Set(sp.map((r) => r.channel)).size
  return {
    accounts, spend, webForms, platformForms: Math.round(webForms * 1.08), callText: s.newLeads.length - webForms, leads: s.newLeads.length,
    costPerLead: safeDiv(spend, s.newLeads.length), platformCostPerLead: safeDiv(spend, sum('conversions')),
    costPerOffer: safeDiv(spend, s.offers.length), profit, roas: spend ? profit / spend : 0,
    contactRate: safeDiv(s.contacted.length, s.net.length), offerRate: safeDiv(s.offers.length, s.net.length),
    contractsPerLead: safeDiv(s.contracts.length, s.newLeads.length), costPerContract: safeDiv(spend, s.contracts.length),
    leadRate: safeDiv(s.newLeads.length, sum('clicks')),
    platform: {
      impressions: sum('impressions'), clicks: sum('clicks'), ctr: safeDiv(sum('clicks'), sum('impressions')), spend,
      cpm: safeDiv(spend * 1000, sum('impressions')), conversions: sum('conversions'), convRate: safeDiv(sum('conversions'), sum('clicks')), perConv: safeDiv(spend, sum('conversions')),
    },
    campaigns: vendors.filter((v) => v.spend).map((v) => {
      const vs = sp.filter((r) => r.vendor === v.name).reduce((a, r) => a + r.spend, 0)
      const vl = computeSets(leads.filter((l) => l.vendor === v.name), scoped)
      return { name: v.name, platform: v.channel, spend: vs, leads: vl.newLeads.length, contracts: vl.contracts.length, costPerContract: safeDiv(vs, vl.contracts.length) }
    }).filter((c) => c.spend > 0).sort((a, b) => b.spend - a.spend),
  }
}

/* ----------------------------- Scorecards ----------------------------- */
export interface ScorecardPeriod { label: string; leads: number; offers: number; contracts: number; closed: number; profit: number; calls: number; contacts: number; qualified: number; talkMinutes: number; netLtc: number | null; grossLtc: number | null; subtotal?: boolean; partial?: boolean }
export interface Scorecard { repId: string; name: string; periods: ScorecardPeriod[] }

export function selectScorecards(data: Dataset, f: Filters, granularity: Granularity | 'total'): Scorecard[] {
  return acqReps.filter((r) => !f.reps.length || f.reps.includes(r.id)).map((rep) => {
    const rf: Filters = { ...f, reps: [rep.id] }
    const toPeriod = (label: string, row: MetricRow, range: DateRange): ScorecardPeriod => {
      const acts = data.activity.filter((a) => a.repId === rep.id && inRange(a.date, range))
      return {
        label, leads: row.sets.newLeads.length, offers: row.sets.offers.length, contracts: row.sets.contracts.length, closed: row.sets.closed.length,
        profit: sumFee(row.sets.closed), calls: acts.reduce((a, r) => a + r.calls, 0), contacts: row.sets.contacted.length, qualified: row.sets.qualified.length,
        talkMinutes: acts.reduce((a, r) => a + r.talkSec, 0) / 60, netLtc: safeDiv(row.sets.net.length, row.sets.contracts.length), grossLtc: safeDiv(row.sets.newLeads.length, row.sets.contracts.length),
      }
    }
    if (granularity === 'total') {
      const row = buildRows(data, rf, 'overall')[0]
      return { repId: rep.id, name: rep.name, periods: [toPeriod('Total', row, f.range)] }
    }
    const rows = buildPeriodRows(data, rf, granularity)
    const periods: ScorecardPeriod[] = []
    const byQuarter = new Map<string, MetricRow[]>()
    for (const r of rows) {
      const p = r as typeof r
      periods.push({ ...toPeriod(p.label, p, p.range), partial: p.partial })
      const q = `Q${Math.floor(p.range.start.getMonth() / 3) + 1} ${p.range.start.getFullYear()}`
      byQuarter.set(q, [...(byQuarter.get(q) ?? []), p])
    }
    const out: ScorecardPeriod[] = []
    let i = 0
    for (const [q, qrows] of byQuarter) {
      const slice = periods.slice(i, i + qrows.length)
      i += qrows.length
      out.push(...slice)
      const sumK = (k: 'leads' | 'offers' | 'contracts' | 'closed' | 'profit' | 'calls' | 'contacts' | 'qualified' | 'talkMinutes') => slice.reduce((a, r) => a + r[k], 0)
      const net = sumSets(qrows).net.length
      out.push({ label: `${q} total`, leads: sumK('leads'), offers: sumK('offers'), contracts: sumK('contracts'), closed: sumK('closed'), profit: sumK('profit'), calls: sumK('calls'), contacts: sumK('contacts'), qualified: sumK('qualified'), talkMinutes: sumK('talkMinutes'), netLtc: safeDiv(net, sumK('contracts')), grossLtc: safeDiv(sumK('leads'), sumK('contracts')), subtotal: true })
    }
    return { repId: rep.id, name: rep.name, periods: out }
  })
}

/** Goal for one scorecard period: monthly goals scale to the period (a week = a quarter of the month). */
export function periodGoal(goals: GoalsMap, key: string, repId: string, range: DateRange | null, granularity: Granularity | 'total'): number | null {
  const g = resolveGoal(goals, key, repId)
  if (g == null) return null
  if (key === 'ltcNet' || key === 'ltcGross') return g
  if (granularity === 'weekly') return g / 4
  if (granularity === 'daily') return g / 30
  if (granularity === 'total' && range) return g * (elapsedDays(range).total / 30)
  return g
}

export { addDays }
