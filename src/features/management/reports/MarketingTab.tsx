import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DateRangeSelect } from '@/components/management/DateRangeSelect'
import { MetricTile } from '@/components/management/MetricTile'
import { ReportTable, type ReportColumn } from '@/components/management/ReportTable'
import { SectionCard } from '@/components/management/SectionCard'
import { TabHeader } from '@/components/management/TabHeader'
import { FilterSelect } from '@/components/ui-shared/FilterSelect'
import { SegmentedControl } from '@/components/ui-shared/SegmentedControl'
import { Skeleton } from '@/components/ui/skeleton'
import { brand } from '@/config/brand'
import { useManagementQuery, useReportFilters } from '@/features/management/hooks'
import type { Mode } from '@/features/management/selectors/metrics'
import { selectMarketing, type MarketingData } from '@/features/management/selectors/reports'
import { formatCompact, formatCurrency, formatNumber, formatPercent, pluralize } from '@/lib/format'
import { formatRangeLabel } from '@/lib/date-ranges'
import { format } from 'date-fns'

const money = (n: number | null) => (n == null ? '—' : formatCurrency(n))

export function MarketingTab() {
  const rf = useReportFilters({ preset: 'last-30' })
  const [scope, setScope] = useState('all')
  const [source, setSource] = useState<'platforms' | 'brand'>('platforms')
  const q = useManagementQuery(['marketing', rf.key, scope], (d) => selectMarketing(d, rf.filters, scope))
  const m = q.data
  const scopeLabel = scope === 'all' ? 'All marketing' : `${scope} account`
  const leads = (x: MarketingData) => (source === 'brand' ? x.leads : x.platformForms + x.callText)
  type C = MarketingData['campaigns'][number]
  const cols: ReportColumn<C>[] = [
    { key: 'name', header: 'Campaign', cell: (c) => c.name, csv: (c) => c.name },
    { key: 'platform', header: 'Platform', cell: (c) => c.platform, csv: (c) => c.platform },
    { key: 'spend', header: 'Spend', align: 'right', cell: (c) => formatCurrency(c.spend), csv: (c) => c.spend },
    { key: 'leads', header: 'Leads', align: 'right', cell: (c) => c.leads, csv: (c) => c.leads },
    { key: 'contracts', header: 'Contracts', align: 'right', cell: (c) => c.contracts || '—', csv: (c) => c.contracts },
    { key: 'cpc', header: 'Cost / contract', align: 'right', cell: (c) => money(c.costPerContract), csv: (c) => c.costPerContract ?? '' },
  ]
  return (
    <>
      <TabHeader title="Marketing" description="Ad spend against what it bought: web forms, call & text leads and the deals they became. Contracts and Profit count against the day their lead arrived." />
      <div className="flex flex-wrap items-center gap-3">
        <FilterSelect label="Marketing scope" value={scope} onChange={(e) => setScope(e.target.value)}>
          <option value="all">All marketing</option><option value="Google Ads">Google Ads account</option><option value="Meta">Meta account</option><option value="PPL">PPL account</option>
        </FilterSelect>
        <SegmentedControl label="Data source" value={source} onChange={setSource} options={[{ value: 'platforms', label: 'Ad platforms' }, { value: 'brand', label: brand.shortName }]} />
        <SegmentedControl<Mode> label="Timing" value={rf.filters.mode} onChange={(mode) => rf.patch({ mode })} options={[{ value: 'arrived', label: 'When the lead arrived' }, { value: 'happened', label: 'When it happened' }]} />
        <DateRangeSelect value={rf.rangeValue} onChange={rf.setRangeValue} />
      </div>
      {!m ? <Skeleton className="h-96 rounded-xl" /> : (
        <>
          <SectionCard title={scopeLabel} description={`${format(rf.range.start, 'MMM d, yyyy')} to ${format(rf.range.end, 'MMM d, yyyy')} · ${pluralize(m.accounts, 'ad account')}`}>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <MetricTile label="Spend" value={formatCurrency(m.spend)} />
              <MetricTile label="Web forms" value={formatNumber(m.webForms)} footnote={`The platforms counted ${formatNumber(m.platformForms)} form fills`} />
              <MetricTile label="Call & text leads" value={formatNumber(m.callText)} />
              <MetricTile label="Cost per lead" value={money(source === 'brand' ? m.costPerLead : m.platformCostPerLead)} footnote={`${pluralize(leads(m), 'lead')} · The platforms say ${money(m.platformCostPerLead)}`} />
              <MetricTile label="Cost per offer" value={money(m.costPerOffer)} />
              <MetricTile label="Profit" value={formatCurrency(m.profit)} footnote={`ROAS ${m.roas.toFixed(1)}x`} />
              <MetricTile label="Contact rate" value={m.contactRate != null ? formatPercent(m.contactRate) : '—'} />
              <MetricTile label="Offer rate" value={m.offerRate != null ? formatPercent(m.offerRate) : '—'} />
              <MetricTile label="Contracts per lead" value={m.contractsPerLead != null ? formatPercent(m.contractsPerLead, 1) : '—'} />
              <MetricTile label="Cost per contract" value={money(m.costPerContract)} />
              <MetricTile label="Lead rate" value={m.leadRate != null ? formatPercent(m.leadRate, 1) : '—'} footnote={`of ${formatNumber(m.platform.clicks)} clicks`} />
              <MetricTile label="ROAS" value={`${m.roas.toFixed(1)}x`} tone="success" footnote="Profit per $1 spent" />
            </div>
            <p className="text-eyebrow mt-6 mb-3">As the platforms report it</p>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
              {([['Impressions', formatCompact(m.platform.impressions)], ['Clicks', formatNumber(m.platform.clicks)], ['CTR', m.platform.ctr != null ? formatPercent(m.platform.ctr, 2) : '—'], ['Spend', formatCurrency(m.platform.spend)], ['CPM', money(m.platform.cpm)], ['Conversions', formatNumber(m.platform.conversions)], ['Conv. rate', m.platform.convRate != null ? formatPercent(m.platform.convRate, 1) : '—'], ['$ per conversion', money(m.platform.perConv)]] as const).map(([l, v]) => (
                <div key={l} className="rounded-lg border border-line p-3"><p className="text-eyebrow">{l}</p><p className="mt-1 text-sm font-semibold tabular-nums">{v}</p></div>
              ))}
            </div>
          </SectionCard>
          {/* "Where the money went" was not observed in detail; this is a simple spend-by-campaign view. */}
          <SectionCard title="Where the money went" bodyClassName="space-y-4">
            <div className="h-[240px]" role="img" aria-label="Spend by campaign">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={m.campaigns} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#a7a7af', fontSize: 10 }} tickLine={false} axisLine={false} interval={0} angle={-20} height={50} textAnchor="end" />
                  <YAxis tick={{ fill: '#a7a7af', fontSize: 10 }} tickLine={false} axisLine={false} width={48} tickFormatter={(v: number) => `$${formatCompact(v)}`} />
                  <Tooltip contentStyle={{ background: '#1d2027', border: '1px solid #2c2c34', borderRadius: 8, fontSize: 11 }} cursor={{ fill: 'rgba(255,255,255,0.04)' }} formatter={(v) => formatCurrency(Number(v))} />
                  <Bar dataKey="spend" fill="#3b82f6" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <ReportTable columns={cols} rows={m.campaigns} rowKey={(c) => c.name} csvName="campaigns" toolbar={false} />
          </SectionCard>
          <span className="sr-only">{formatRangeLabel(rf.range)}</span>
        </>
      )}
    </>
  )
}
