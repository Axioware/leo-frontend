import { addDays, endOfDay, endOfMonth, endOfWeek, format, getWeek, startOfDay, startOfMonth, startOfWeek } from 'date-fns'
import { DEMO_NOW } from '@/mocks/now'
import { vendors } from '@/mocks/management/channels'
import { acqReps, dispoReps, personById } from '@/mocks/management/people'
import type { Dataset, Lead, SpendRow } from '@/mocks/management/types'
import type { DateRange } from '@/lib/date-ranges'

export type Mode = 'happened' | 'arrived'

export interface Filters {
  range: DateRange
  mode: Mode
  channels: string[]
  vendors: string[]
  teams: string[]
  reps: string[]
  cameInBy: string[]
}

export const emptyFilters = (range: DateRange): Filters => ({ range, mode: 'happened', channels: [], vendors: [], teams: [], reps: [], cameInBy: [] })

export const filtersKey = (f: Filters) =>
  JSON.stringify([f.range.start.getTime(), f.range.end.getTime(), f.mode, f.channels, f.vendors, f.teams, f.reps, f.cameInBy])

const inWindow = (t: number | null | undefined, r: DateRange) => t != null && t >= r.start.getTime() && t <= r.end.getTime()
export const inRange = inWindow

/** Channel/Vendor chip semantics: matches a selected channel OR a selected vendor. */
export function attributeFilter(leads: Lead[], f: Filters): Lead[] {
  return leads.filter((l) => {
    if (f.channels.length || f.vendors.length) {
      if (!(f.channels.includes(l.channel) || f.vendors.includes(l.vendor))) return false
    }
    if (f.teams.length && !f.teams.includes(l.team)) return false
    if (f.reps.length && !(l.repId && f.reps.includes(l.repId))) return false
    if (f.cameInBy.length && !f.cameInBy.includes(l.cameInBy)) return false
    return true
  })
}

export function filterSpend(rows: SpendRow[], f: Filters): SpendRow[] {
  return rows.filter((s) => {
    if (!inWindow(s.date, f.range)) return false
    if (f.channels.length || f.vendors.length) return f.channels.includes(s.channel) || f.vendors.includes(s.vendor)
    return true
  })
}

/** Does `ts` (an event on `lead`) count under the current mode? */
export const counts = (lead: Lead, ts: number | null | undefined, f: Filters): boolean =>
  ts != null && (f.mode === 'arrived' ? inWindow(lead.createdAt, f.range) && ts <= DEMO_NOW.getTime() : inWindow(ts, f.range))

export interface MetricSets {
  newLeads: Lead[]
  net: Lead[]
  excluded: Lead[]
  contacted: Lead[]
  qualified: Lead[]
  offers: Lead[]
  sent: Lead[]
  contracts: Lead[]
  closed: Lead[]
  cancelled: Lead[]
  /** Balances: right now, ignoring the range. */
  escrow: Lead[]
  stuck: Lead[]
  qualNoOffer: Lead[]
  netUnqualified: Lead[]
  offerNoContract: Lead[]
  novation: Lead[]
  cash: Lead[]
}

export function computeSets(leads: Lead[], f: Filters): MetricSets {
  const inArr = (l: Lead) => inWindow(l.createdAt, f.range)
  const newLeads = leads.filter(inArr)
  const net = newLeads.filter((l) => !l.excluded)
  const excluded = newLeads.filter((l) => l.excluded)
  const ev = (field: 'contactedAt' | 'qualifiedAt' | 'offerAt' | 'sentAt' | 'contractAt') => leads.filter((l) => counts(l, l[field], f))
  const contracts = ev('contractAt')
  const offers = ev('offerAt')
  const qualified = ev('qualifiedAt')
  const contacted = ev('contactedAt')
  const closed = leads.filter((l) => l.deal && counts(l, l.deal.closedAt, f))
  const cancelled = leads.filter((l) => l.deal && counts(l, l.deal.cancelledAt, f))
  return {
    newLeads, net, excluded, contacted, qualified, offers, sent: ev('sentAt'), contracts, closed, cancelled,
    escrow: leads.filter((l) => l.deal?.status === 'escrow'),
    stuck: leads.filter((l) => l.deal?.status === 'stuck'),
    qualNoOffer: qualified.filter((l) => !l.offerAt),
    netUnqualified: net.filter((l) => !l.qualifiedAt),
    offerNoContract: offers.filter((l) => !l.contractAt),
    novation: contracts.filter((l) => l.deal?.dealType === 'Novation'),
    cash: contracts.filter((l) => l.deal?.dealType === 'Cash'),
  }
}

export const sumFee = (ls: Lead[]) => ls.reduce((s, l) => s + (l.deal?.fee ?? 0), 0)
export const sumUnderMao = (ls: Lead[]) => ls.reduce((s, l) => s + l.underMao, 0)

export interface MetricRow {
  key: string
  label: string
  sets: MetricSets
  spend: number
  repIds: string[]
}

export const safeDiv = (a: number, b: number) => (b > 0 ? a / b : null)

/** Net/gross lead → contract expressed as "leads per contract" (null when no contracts). */
export function ltcOf(sets: MetricSets, basis: 'net' | 'gross' = 'net'): number | null {
  return safeDiv(basis === 'net' ? sets.net.length : sets.newLeads.length, sets.contracts.length)
}

export type Dimension = 'rep' | 'channel' | 'vendor' | 'team' | 'inspection' | 'occupancy' | 'condition' | 'overall' | 'dispo' | 'dealType'

export function groupKeys(dim: Dimension): string[] {
  switch (dim) {
    case 'rep': return [...acqReps.map((r) => r.id), 'unclaimed']
    case 'channel': return ['Google Ads', 'Meta', 'PPL', 'Cold Call', 'Referral', 'Other']
    case 'vendor': return vendors.map((v) => v.name)
    case 'dispo': return dispoReps.map((r) => r.id)
    case 'dealType': return ['Wholesale', 'Novation', 'Cash', 'No deal type']
    case 'team': return ['Team A', 'Team B']
    case 'inspection': case 'occupancy': case 'condition': return ['Not set']
    default: return ['all']
  }
}
export function dimensionValue(l: Lead, dim: Dimension): string {
  switch (dim) {
    case 'rep': return l.repId ?? 'unclaimed'
    case 'channel': return l.channel
    case 'vendor': return l.vendor
    case 'team': return l.team
    case 'dispo': return l.deal?.dispoRepId ?? 'none'
    case 'dealType': return l.deal ? (l.deal.dealType ?? 'No deal type') : 'none'
    case 'inspection': return l.inspection ?? 'Not set'
    case 'occupancy': return l.occupancy ?? 'Not set'
    case 'condition': return l.condition ?? 'Not set'
    default: return 'all'
  }
}

export function dimensionLabel(key: string, dim: Dimension): string {
  if (dim === 'dispo') return personById(key)?.name ?? key
  if (dim === 'rep') return key === 'unclaimed' ? 'Unclaimed' : (personById(key)?.name ?? key)
  if (dim === 'overall') return 'Whole company'
  return key
}

/** Groups leads by a dimension and computes metric sets (and allocated spend) per group. */
export function buildRows(data: Dataset, f: Filters, dim: Dimension): MetricRow[] {
  const leads = attributeFilter(data.leads, f)
  const spendRows = filterSpend(data.spend, f)
  const keys = new Set(groupKeys(dim))
  for (const l of leads) if (dimensionValue(l, dim) !== 'none') keys.add(dimensionValue(l, dim))
  const rows: MetricRow[] = []
  for (const key of keys) {
    const subset = leads.filter((l) => dimensionValue(l, dim) === key && (dim !== 'dispo' && dim !== 'dealType' || l.deal))
    let spend = 0
    if (dim === 'overall') spend = spendRows.reduce((s, r) => s + r.spend, 0)
    else if (dim === 'channel') spend = spendRows.filter((r) => r.channel === key).reduce((s, r) => s + r.spend, 0)
    else if (dim === 'vendor') spend = spendRows.filter((r) => r.vendor === key).reduce((s, r) => s + r.spend, 0)
    else {
      // Rep/team/field spend is allocated by each group's share of new leads in the same period.
      const total = spendRows.reduce((s, r) => s + r.spend, 0)
      const all = leads.filter((l) => inWindow(l.createdAt, f.range)).length
      const mine = subset.filter((l) => inWindow(l.createdAt, f.range)).length
      spend = all ? (total * mine) / all : 0
    }
    rows.push({ key, label: dimensionLabel(key, dim), sets: computeSets(subset, f), spend, repIds: [] })
  }
  return rows
}

export const sumSets = (rows: MetricRow[]): MetricSets => {
  const merge = (k: keyof MetricSets) => rows.flatMap((r) => r.sets[k])
  return {
    newLeads: merge('newLeads'), net: merge('net'), excluded: merge('excluded'), contacted: merge('contacted'), qualified: merge('qualified'),
    offers: merge('offers'), sent: merge('sent'), contracts: merge('contracts'), closed: merge('closed'), cancelled: merge('cancelled'),
    escrow: merge('escrow'), stuck: merge('stuck'), qualNoOffer: merge('qualNoOffer'), netUnqualified: merge('netUnqualified'),
    offerNoContract: merge('offerNoContract'), novation: merge('novation'), cash: merge('cash'),
  }
}

export const allReps = [...acqReps, ...dispoReps]

export type Granularity = 'daily' | 'weekly' | 'monthly'

export interface PeriodRow extends MetricRow {
  range: DateRange
  partial: boolean
}

/** One row per Sun–Sat week (or day / month) across the range, plus the per-period filter range. */
export function buildPeriodRows(data: Dataset, f: Filters, granularity: Granularity): PeriodRow[] {
  const rows: PeriodRow[] = []
  const unit = (d: Date) =>
    granularity === 'daily'
      ? { s: startOfDay(d), e: endOfDay(d) }
      : granularity === 'weekly'
        ? { s: startOfWeek(d, { weekStartsOn: 0 }), e: endOfWeek(d, { weekStartsOn: 0 }) }
        : { s: startOfMonth(d), e: endOfMonth(d) }
  let cursor = f.range.start
  while (cursor <= f.range.end) {
    const { s, e } = unit(cursor)
    const range = { start: s, end: e }
    const pf = { ...f, range }
    const row = buildRows(data, pf, 'overall')[0]
    const label =
      granularity === 'weekly' ? `Wk ${getWeek(s)} · ${format(s, 'MM/dd')} - ${format(e, 'MM/dd')}`
      : granularity === 'daily' ? format(s, 'EEE MMM d')
      : format(s, 'MMMM yyyy')
    rows.push({ ...row, key: String(s.getTime()), label, range, partial: e.getTime() > DEMO_NOW.getTime() })
    cursor = addDays(e, 1)
  }
  return rows
}
