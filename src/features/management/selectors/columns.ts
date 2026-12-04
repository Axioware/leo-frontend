import { formatCurrency, formatPercent, formatRatio } from '@/lib/format'
import type { Lead } from '@/mocks/management/types'
import { channels } from '@/mocks/management/channels'
import { safeDiv, sumFee, sumUnderMao, type MetricRow, type MetricSets } from '@/features/management/selectors/metrics'

export type ColumnKind = 'int' | 'currency' | 'ratio' | 'percent' | 'decimal'

export interface MetricColumn {
  key: string
  header: string
  kind: ColumnKind
  /** Numeric value for the row (null = empty). Ratios return leads-per-contract. */
  value: (r: MetricRow) => number | null
  /** When present, the number is clickable and lists these leads. */
  leads?: (r: MetricRow) => Lead[]
  /** Aggregates for the total row; defaults to summing `value`. */
  total?: (rows: MetricRow[], summed: MetricRow) => number | null
}

export function formatMetric(kind: ColumnKind, v: number | null): string {
  if (v == null || (v === 0 && kind !== 'ratio')) return '—'
  switch (kind) {
    case 'int': return Math.round(v).toLocaleString('en-US')
    case 'currency': return formatCurrency(v)
    case 'percent': return formatPercent(v)
    case 'decimal': return v.toFixed(1)
    case 'ratio': return formatRatio(v, 1)
  }
}

const count = (key: keyof MetricSets, header: string, extra?: Partial<MetricColumn>): MetricColumn => ({
  key, header, kind: 'int', value: (r) => r.sets[key].length, leads: (r) => r.sets[key], ...extra,
})
const ratio = (key: string, header: string, num: (s: MetricSets) => number, den: (s: MetricSets) => number, kind: ColumnKind): MetricColumn => ({
  key, header, kind, value: (r) => safeDiv(num(r.sets), den(r.sets)),
})
const channelCol = (c: string): MetricColumn => ({
  key: `ch-${c}`, header: c, kind: 'int',
  value: (r) => r.sets.newLeads.filter((l) => l.channel === c).length,
  leads: (r) => r.sets.newLeads.filter((l) => l.channel === c),
})

/** ~43 acquisitions columns for the Detailed → Acquisitions tables and the Overview breakdown. */
export const acqColumns: MetricColumn[] = [
  count('newLeads', 'Total'),
  ...[...channels].sort().map(channelCol),
  { key: 'no-channel', header: 'No channel', kind: 'int', value: () => 0 },
  count('excluded', 'Excluded'),
  ratio('excluded-pct', 'Excluded %', (s) => s.excluded.length, (s) => s.newLeads.length, 'percent'),
  count('net', 'Net'),
  { key: 'reps', header: 'Reps', kind: 'int', value: (r) => new Set(r.sets.net.map((l) => l.repId).filter(Boolean)).size },
  { key: 'net-per-rep', header: 'Net / rep', kind: 'decimal', value: (r) => safeDiv(r.sets.net.length, new Set(r.sets.net.map((l) => l.repId).filter(Boolean)).size) },
  count('netUnqualified', 'Net - Unqualified'),
  count('qualNoOffer', 'Qualified - No Offer'),
  count('offers', 'Offers'),
  count('offerNoContract', 'Offer - No Contract'),
  count('sent', 'Sent'),
  ratio('sent-signed', 'Sent → signed', (s) => s.contracts.length, (s) => s.sent.length, 'percent'),
  count('contracts', 'Contracts'),
  count('novation', 'Novation'),
  count('cash', 'Cash'),
  { key: 'net-ltc', header: 'Net LTC', kind: 'ratio', value: (r) => safeDiv(r.sets.net.length, r.sets.contracts.length) },
  { key: 'gross-ltc', header: 'Gross LTC', kind: 'ratio', value: (r) => safeDiv(r.sets.newLeads.length, r.sets.contracts.length) },
  ratio('lto', 'LTO', (s) => s.offers.length, (s) => s.net.length, 'percent'),
  count('escrow', 'In Escrow'),
  count('closed', 'Closed'),
  count('cancelled', 'Cancelled'),
  count('stuck', 'Stuck'),
  { key: 'profit', header: 'Profit', kind: 'currency', value: (r) => sumFee(r.sets.closed) },
  { key: 'spend', header: 'Spend', kind: 'currency', value: (r) => r.spend },
  { key: 'cpl', header: 'Cost / lead', kind: 'currency', value: (r) => safeDiv(r.spend, r.sets.newLeads.length), total: (_, t) => safeDiv(t.spend, t.sets.newLeads.length) },
  { key: 'cpo', header: 'Cost / offer', kind: 'currency', value: (r) => safeDiv(r.spend, r.sets.offers.length), total: (_, t) => safeDiv(t.spend, t.sets.offers.length) },
  { key: 'cpc', header: 'Cost / contract', kind: 'currency', value: (r) => safeDiv(r.spend, r.sets.contracts.length), total: (_, t) => safeDiv(t.spend, t.sets.contracts.length) },
  { key: 'roas', header: 'ROAS', kind: 'decimal', value: (r) => safeDiv(sumFee(r.sets.closed), r.spend), total: (_, t) => safeDiv(sumFee(t.sets.closed), t.spend) },
  count('contacted', 'Contacted'),
  count('qualified', 'Qualified'),
  ratio('contact-rate', 'Contact rate', (s) => s.contacted.length, (s) => s.net.length, 'percent'),
  ratio('qual-rate', 'Qualified rate', (s) => s.qualified.length, (s) => s.contacted.length, 'percent'),
  ratio('offer-rate', 'Offer rate', (s) => s.offers.length, (s) => s.qualified.length, 'percent'),
  ratio('offer-contract', 'Offer → contract', (s) => s.contracts.length, (s) => s.offers.length, 'percent'),
  { key: 'avg-profit', header: 'Avg profit', kind: 'currency', value: (r) => safeDiv(sumFee(r.sets.closed), r.sets.closed.length) },
  { key: 'under-mao', header: 'Under MAO', kind: 'currency', value: (r) => sumUnderMao(r.sets.contracts) },
]

export const acqPresets: Record<string, string[]> = {
  Default: ['newLeads', 'excluded', 'net', 'offers', 'contracts', 'net-ltc', 'escrow', 'closed', 'profit', 'spend', 'cpc'],
  Compact: ['newLeads', 'net', 'offers', 'contracts', 'profit'],
  Full: acqColumns.map((c) => c.key),
}
export const empirePreset: Record<string, string[]> = {
  Empire: ['newLeads', 'excluded', 'net', 'netUnqualified', 'qualNoOffer', 'offers', 'offerNoContract', 'sent', 'contracts', 'net-ltc', 'lto', 'escrow', 'profit', 'spend', 'cpc'],
  Compact: acqPresets.Compact,
  Full: acqPresets.Full,
}

export const dispoColumns: MetricColumn[] = [
  { key: 'deals', header: 'Deals', kind: 'int', value: (r) => r.sets.contracts.length, leads: (r) => r.sets.contracts },
  count('closed', 'Closed'),
  { key: 'profit', header: 'Profit', kind: 'currency', value: (r) => sumFee(r.sets.closed) },
  { key: 'revenue', header: 'Revenue', kind: 'currency', value: (r) => r.sets.closed.reduce((s, l) => s + l.askingPrice, 0) },
  { key: 'avg', header: 'Avg profit', kind: 'currency', value: (r) => safeDiv(sumFee(r.sets.closed), r.sets.closed.length) },
  count('escrow', 'In escrow'),
  { key: 'escrow-fees', header: 'Escrow profit', kind: 'currency', value: (r) => sumFee(r.sets.escrow) },
  count('stuck', 'Stuck'),
  count('cancelled', 'Cancelled'),
  ratio('sign-close', 'Signed → close', (s) => s.closed.length, (s) => s.contracts.length, 'percent'),
]
export const dispoPresets: Record<string, string[]> = {
  Default: ['deals', 'closed', 'profit', 'avg', 'escrow', 'stuck', 'cancelled'],
  Compact: ['deals', 'closed', 'profit'],
  Full: dispoColumns.map((c) => c.key),
}

export const overviewColumns: MetricColumn[] = [
  count('newLeads', 'New leads'),
  count('net', 'Net leads'),
  ratio('lead-net', 'Lead → net', (s) => s.net.length, (s) => s.newLeads.length, 'percent'),
  count('offers', 'Offers'),
  { key: 'gross-ltc', header: 'Gross lead → contract', kind: 'ratio', value: (r) => safeDiv(r.sets.newLeads.length, r.sets.contracts.length) },
  { key: 'net-ltc', header: 'Net lead → contract', kind: 'ratio', value: (r) => safeDiv(r.sets.net.length, r.sets.contracts.length) },
  ratio('offer-contract', 'Offer → contract', (s) => s.contracts.length, (s) => s.offers.length, 'percent'),
  count('contracts', 'Contracts'),
  count('escrow', 'Deals in escrow'),
  { key: 'escrow-fees', header: 'In escrow', kind: 'currency', value: (r) => sumFee(r.sets.escrow) },
  count('closed', 'Closed'),
  count('stuck', 'Stuck'),
  count('cancelled', 'Cancelled'),
  { key: 'profit', header: 'Profit', kind: 'currency', value: (r) => sumFee(r.sets.closed) },
]
