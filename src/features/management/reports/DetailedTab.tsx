import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { SlidersHorizontal } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { DateRangeSelect } from '@/components/management/DateRangeSelect'
import { ReportChips } from '@/components/management/FilterChips'
import { MetricTable } from '@/components/management/MetricTable'
import { ReportTable, type ReportColumn } from '@/components/management/ReportTable'
import { SectionCard } from '@/components/management/SectionCard'
import { SubTabs } from '@/components/management/SubTabs'
import { TabHeader } from '@/components/management/TabHeader'
import { Card } from '@/components/ui-shared/Card'
import { SegmentedControl } from '@/components/ui-shared/SegmentedControl'
import { Skeleton } from '@/components/ui/skeleton'
import { Sheet } from '@/components/ui/sheet'
import { useManagementQuery, useReportFilters } from '@/features/management/hooks'
import { acqColumns, acqPresets, dispoColumns, dispoPresets, empirePreset } from '@/features/management/selectors/columns'
import { buildPeriodRows, buildRows, type Dimension, type Granularity, type Mode } from '@/features/management/selectors/metrics'
import { selectLocations, selectPipeline, trendMetrics } from '@/features/management/selectors/reports'
import { formatCurrency, formatNumber, formatPercent } from '@/lib/format'
import { formatRangeLabel } from '@/lib/date-ranges'

type Sub = 'acquisitions' | 'dispositions' | 'trends' | 'pipeline' | 'locations'
const subTabs: { value: Sub; label: string }[] = [
  { value: 'acquisitions', label: 'Acquisitions' }, { value: 'dispositions', label: 'Dispositions' }, { value: 'trends', label: 'Trends' },
  { value: 'pipeline', label: 'Pipeline' }, { value: 'locations', label: 'Locations' },
]
const descriptions: Record<Sub, string> = {
  acquisitions: 'The sheet, company, by period, reps, teams, channels and vendors.',
  dispositions: 'The sheet, company, by period, reps, teams, channels and vendors.',
  trends: 'Up to four numbers over time on one chart, with the sheet under it.',
  pipeline: 'Where leads sit, how long they sit, and why they die.',
  locations: 'Where leads and contracts come from, state by state.',
}
const COLORS = ['#60a5fa', '#22c55e', '#f59e0b', '#c084fc']

function SheetSections({ kind, f, granularity }: { kind: 'acq' | 'dispo'; f: ReturnType<typeof useReportFilters>['filters']; granularity: Granularity }) {
  const dims: { title: string; dim: Dimension; first: string }[] = kind === 'acq'
    ? [{ title: 'By acquisitions rep', dim: 'rep', first: 'Rep' }, { title: 'By team', dim: 'team', first: 'Team' }, { title: 'By channel', dim: 'channel', first: 'Channel' }, { title: 'By vendor', dim: 'vendor', first: 'Vendor' }]
    : [{ title: 'By dispo rep', dim: 'dispo', first: 'Dispo rep' }, { title: 'By deal type', dim: 'dealType', first: 'Deal type' }, { title: 'By channel', dim: 'channel', first: 'Channel' }]
  const q = useManagementQuery(['detailed', kind, JSON.stringify([f.range.start, f.range.end, f.mode, f.channels, f.vendors, f.teams, f.reps, f.cameInBy]), granularity], (d) => ({
    company: buildRows(d, f, 'overall'),
    periods: buildPeriodRows(d, f, granularity),
    groups: dims.map((x) => buildRows(d, f, x.dim).filter((r) => r.sets.newLeads.length + r.sets.contracts.length + r.sets.closed.length + r.sets.escrow.length > 0 || x.dim === 'rep' || x.dim === 'dispo')),
  }))
  if (!q.data) return <Skeleton className="h-96 rounded-xl" />
  const cols = kind === 'acq' ? acqColumns : dispoColumns
  const presets = kind === 'acq' ? acqPresets : dispoPresets
  return (
    <>
      <SectionCard title="The whole company" bodyClassName="px-0 py-4"><MetricTable rows={q.data.company} columns={cols} firstHeader="Company" presets={kind === 'acq' ? empirePreset : presets} csvName={`${kind}-company`} showTotal={false} /></SectionCard>
      <SectionCard title="Period by period" bodyClassName="px-0 py-4">
        <MetricTable rows={q.data.periods} columns={cols} firstHeader="Period" presets={presets} csvName={`${kind}-periods`} />
        <p className="px-5 pt-3 text-[10.5px] text-muted-2">Spend columns won't always add up to the footer: some spend can't be attributed to a rep, team or period.</p>
      </SectionCard>
      {dims.map((x, i) => (
        <SectionCard key={x.title} title={x.title} bodyClassName="px-0 py-4"><MetricTable rows={q.data![ 'groups'][i]} columns={cols} firstHeader={x.first} presets={presets} csvName={`${kind}-${x.dim}`} /></SectionCard>
      ))}
    </>
  )
}

function TrendsSection({ f, granularity }: { f: ReturnType<typeof useReportFilters>['filters']; granularity: Granularity }) {
  const [slots, setSlots] = useState([{ key: 'netLeads', on: true }, { key: 'contracts', on: true }, { key: 'costPerLead', on: true }, { key: 'profit', on: false }])
  const q = useManagementQuery(['trends', JSON.stringify([f.range.start, f.range.end, f.mode, f.channels, f.vendors, f.teams, f.reps, f.cameInBy]), granularity], (d) => buildPeriodRows(d, f, granularity))
  const rows = q.data
  const chart = useMemo(() => {
    if (!rows) return []
    return rows.map((r, i) => {
      const point: Record<string, string | number | null> = { label: r.label }
      slots.forEach((s, si) => {
        const m = trendMetrics.find((t) => t.key === s.key)!
        const v = m.get(r)
        point[`m${si}`] = r.partial ? null : v
        point[`p${si}`] = r.partial || (rows[i + 1]?.partial ?? false) ? v : null
      })
      return point
    })
  }, [rows, slots])
  if (!rows) return <Skeleton className="h-96 rounded-xl" />
  const columns: ReportColumn<(typeof rows)[number]>[] = [
    { key: 'p', header: 'Period', cell: (r) => r.label, csv: (r) => r.label },
    ...slots.filter((s) => s.on).map((s) => {
      const m = trendMetrics.find((t) => t.key === s.key)!
      return { key: s.key, header: m.label, align: 'right' as const, cell: (r: (typeof rows)[number]) => (m.kind === 'money' ? formatCurrency(m.get(r)) : formatNumber(m.get(r))), csv: (r: (typeof rows)[number]) => m.get(r) }
    }),
  ]
  return (
    <>
      <SectionCard title="Business health" description={`By ${granularity === 'daily' ? 'day' : granularity === 'weekly' ? 'week' : 'month'}, whole company.`}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {slots.map((s, i) => {
            const m = trendMetrics.find((t) => t.key === s.key)!
            const total = rows.reduce((a, r) => a + m.get(r), 0)
            const value = m.kind === 'money' && m.key.startsWith('cost') ? (() => { const n = rows.reduce((a, r) => a + (m.key === 'costPerLead' ? r.sets.newLeads.length : r.sets.contracts.length), 0); return n ? rows.reduce((a, r) => a + r.spend, 0) / n : 0 })() : total
            return (
              <div key={i} className="rounded-xl border border-line bg-paper/40 p-3">
                <div className="flex items-center gap-2">
                  <input type="checkbox" aria-label={`Show metric ${i + 1}`} checked={s.on} onChange={() => setSlots((p) => p.map((x, xi) => (xi === i ? { ...x, on: !x.on } : x)))} className="size-3.5 accent-[var(--brand-strong)]" />
                  <span aria-hidden className="size-2.5 rounded-sm" style={{ background: COLORS[i], borderRadius: i % 2 ? '9999px' : 2 }} />
                  <select aria-label={`Metric ${i + 1}`} value={s.key} onChange={(e) => setSlots((p) => p.map((x, xi) => (xi === i ? { ...x, key: e.target.value } : x)))} className="h-7 flex-1 rounded-md border border-line bg-surface px-1.5 text-xs">
                    {trendMetrics.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
                  </select>
                </div>
                <div className="font-numerals mt-2 !text-[34px]">{m.kind === 'money' ? formatCurrency(value) : formatNumber(value)}</div>
                <p className="text-[11px] text-muted">{formatCurrency(rows.reduce((a, r) => a + r.spend, 0))} spend, {formatNumber(rows.reduce((a, r) => a + r.sets.newLeads.length, 0))} leads</p>
              </div>
            )
          })}
        </div>
        <div className="mt-5 h-[320px]" role="img" aria-label="Trends line chart">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chart} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#a7a7af', fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis yAxisId="count" tick={{ fill: '#a7a7af', fontSize: 10 }} tickLine={false} axisLine={false} width={36} />
              <YAxis yAxisId="money" orientation="right" tick={{ fill: '#a7a7af', fontSize: 10 }} tickLine={false} axisLine={false} width={56} tickFormatter={(v: number) => `$${v}`} />
              <Tooltip contentStyle={{ background: '#1d2027', border: '1px solid #2c2c34', borderRadius: 8, fontSize: 11 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {slots.map((s, i) => {
                if (!s.on) return null
                const m = trendMetrics.find((t) => t.key === s.key)!
                const axis = m.kind === 'money' ? 'money' : 'count'
                return [
                  <Line key={`m${i}`} yAxisId={axis} dataKey={`m${i}`} name={m.label} stroke={COLORS[i]} strokeWidth={2} dot={false} connectNulls={false} isAnimationActive={false} />,
                  <Line key={`p${i}`} yAxisId={axis} dataKey={`p${i}`} name={`${m.label} (partial)`} stroke={COLORS[i]} strokeWidth={2} strokeDasharray="4 4" dot={false} legendType="none" tooltipType="none" isAnimationActive={false} />,
                ]
              })}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </SectionCard>
      <SectionCard title="Period by period" bodyClassName="px-0 py-4"><ReportTable columns={columns} rows={rows} rowKey={(r) => r.key} csvName="trends" /></SectionCard>
    </>
  )
}

function ListBars({ title, items }: { title: string; items: { label: string; value: number }[] }) {
  const max = Math.max(1, ...items.map((i) => i.value))
  return (
    <SectionCard title={title}>
      {items.length === 0 ? <p className="text-xs text-muted">Nothing recorded in this range.</p> : (
        <ol className="space-y-2.5">
          {items.map((it, i) => (
            <li key={it.label} className="grid grid-cols-[20px_1fr_36px] items-center gap-2 text-xs"><span className="text-muted-2">{i + 1}</span>
              <div><div className="mb-1">{it.label}</div><div className="h-1.5 rounded-full bg-ink/10"><div className="h-full rounded-full bg-brand-strong" style={{ width: `${(it.value / max) * 100}%` }} /></div></div>
              <span className="text-right tabular-nums">{it.value}</span></li>
          ))}
        </ol>
      )}
    </SectionCard>
  )
}

function DistChart({ title, items }: { title: string; items: { label: string; value: number }[] }) {
  return (
    <SectionCard title={title}>
      <div className="h-[220px]" role="img" aria-label={title}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={items} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: '#a7a7af', fontSize: 10 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: '#a7a7af', fontSize: 10 }} tickLine={false} axisLine={false} width={30} />
            <Tooltip contentStyle={{ background: '#1d2027', border: '1px solid #2c2c34', borderRadius: 8, fontSize: 11 }} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
            <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </SectionCard>
  )
}

function PipelineSection({ f }: { f: ReturnType<typeof useReportFilters>['filters'] }) {
  const q = useManagementQuery(['pipeline', JSON.stringify([f.range.start, f.range.end, f.mode, f.channels, f.vendors, f.teams, f.reps, f.cameInBy])], (d) => selectPipeline(d, f))
  if (!q.data) return <Skeleton className="h-96 rounded-xl" />
  const p = q.data
  const max = Math.max(1, p.cohort[0].value)
  type B = (typeof p.board)[number]
  const cols: ReportColumn<B>[] = [
    { key: 's', header: 'Stage', cell: (r) => r.stage, csv: (r) => r.stage },
    { key: 'live', header: 'Live', align: 'right', cell: (r) => r.live, csv: (r) => r.live },
    { key: 'share', header: 'Share', align: 'right', cell: (r) => formatPercent(r.share), csv: (r) => r.share },
    { key: 'age', header: 'Avg age', align: 'right', cell: (r) => `${Math.round(r.avgAge)}d`, csv: (r) => r.avgAge },
    { key: 'old', header: 'Oldest', align: 'right', cell: (r) => `${Math.round(r.oldest)}d`, csv: (r) => r.oldest },
  ]
  return (
    <>
      <SectionCard title="Cohort funnel" description="Leads that arrived in the range, and how far they got.">
        <ul className="space-y-2">
          {p.cohort.map((c, i) => (
            <li key={c.label} className="grid grid-cols-[150px_1fr] items-center gap-3 text-xs"><span className="text-muted">{c.label}</span>
              <div className="h-7 rounded-md bg-ink/5"><div className="flex h-full items-center rounded-md px-2 font-semibold text-white" style={{ width: `${Math.max(4, (c.value / max) * 100)}%`, background: i === p.cohort.length - 1 ? '#22c55e' : '#3b82f6' }}>{c.value}</div></div></li>
          ))}
        </ul>
      </SectionCard>
      <SectionCard title="The board right now" bodyClassName="px-0 py-4"><ReportTable columns={cols} rows={p.board} rowKey={(r) => r.stage} csvName="board" presets={{ Default: cols.map((c) => c.key) }} /></SectionCard>
      <div className="grid gap-5 xl:grid-cols-3">
        <ListBars title="Why leads died" items={p.died} />
        <ListBars title="Why contracts were cancelled" items={p.cancelled} />
        <ListBars title="Why leads went cold" items={p.cold} />
      </div>
      <div className="grid gap-5 xl:grid-cols-2"><DistChart title="Time in stage" items={p.timeInStage} /><DistChart title="Time in pipeline" items={p.timeInPipeline} /></div>
    </>
  )
}

function LocationsSection({ f }: { f: ReturnType<typeof useReportFilters>['filters'] }) {
  const q = useManagementQuery(['locations', JSON.stringify([f.range.start, f.range.end, f.mode, f.channels, f.vendors, f.teams, f.reps, f.cameInBy])], (d) => selectLocations(d, f))
  if (!q.data) return <Skeleton className="h-96 rounded-xl" />
  const { states, cities, insights } = q.data
  const sc: ReportColumn<(typeof states)[number]>[] = [
    { key: 'n', header: 'State', cell: (r) => r.name, csv: (r) => r.name },
    { key: 'l', header: 'Leads', align: 'right', cell: (r) => r.leads, csv: (r) => r.leads },
    { key: 'c', header: 'Contracts', align: 'right', cell: (r) => r.contracts || '—', csv: (r) => r.contracts },
    { key: 'p', header: 'Profit', align: 'right', cell: (r) => (r.profit ? formatCurrency(r.profit) : '—'), csv: (r) => r.profit },
  ]
  const cc: ReportColumn<(typeof cities)[number]>[] = [
    { key: 'n', header: 'City', cell: (r) => r.name, csv: (r) => r.name },
    { key: 's', header: 'State', cell: (r) => r.state, csv: (r) => r.state },
    ...sc.slice(1),
  ]
  return (
    <>
      {/* The reference's map visual was not observed; a simple bar chart stands in for the market map. */}
      <DistChart title="Market map" items={states.slice(0, 12).map((s) => ({ label: s.name, value: s.leads }))} />
      <SectionCard title="What stands out"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{insights.map((i) => <div key={i.title} className="rounded-xl border border-line bg-paper/40 p-3"><p className="text-eyebrow">{i.title}</p><p className="mt-1 text-sm font-medium">{i.value}</p></div>)}</div></SectionCard>
      <SectionCard title="State by state" bodyClassName="px-0 py-4"><ReportTable columns={sc} rows={states} rowKey={(r) => r.name} csvName="states" /></SectionCard>
      <SectionCard title="Cities" bodyClassName="px-0 py-4"><ReportTable columns={cc} rows={cities} rowKey={(r) => `${r.name}${r.state}`} csvName="cities" /></SectionCard>
    </>
  )
}

export function DetailedTab() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('d')
  const sub: Sub = subTabs.some((t) => t.value === raw) ? (raw as Sub) : 'acquisitions'
  const rf = useReportFilters({ preset: 'last-6-weeks' })
  const [granularity, setGranularity] = useState<Granularity>(sub === 'trends' ? 'weekly' : 'weekly')
  const [adjust, setAdjust] = useState(false)
  const [toggles, setToggles] = useState({ archived: true, novations: false })
  const showGranularity = sub === 'trends'

  return (
    <>
      <TabHeader title="Detailed reports" description={descriptions[sub]} />
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedControl<Mode> label="Timing" value={rf.filters.mode} onChange={(mode) => rf.patch({ mode })} options={[{ value: 'happened', label: 'When it happened' }, { value: 'arrived', label: 'When the lead arrived' }]} />
        {showGranularity && <SegmentedControl<Granularity> label="Granularity" value={granularity} onChange={setGranularity} options={[{ value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }]} />}
        <DateRangeSelect value={rf.rangeValue} onChange={rf.setRangeValue} />
        <span className="text-xs text-muted">{formatRangeLabel(rf.range)}</span>
        <button type="button" onClick={() => setAdjust(true)} className="ml-auto inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10"><SlidersHorizontal className="size-3.5" aria-hidden /> Make Adjustments</button>
      </div>
      <SubTabs label="Detailed report sections" value={sub} onChange={(d) => setParams({ s: 'detailed', d })} tabs={subTabs} />
      <div className="flex flex-wrap gap-2"><ReportChips filters={rf.filters} onChange={rf.patch} /></div>
      {sub === 'acquisitions' && <SheetSections key="a" kind="acq" f={rf.filters} granularity="weekly" />}
      {sub === 'dispositions' && <SheetSections key="d" kind="dispo" f={rf.filters} granularity="weekly" />}
      {sub === 'trends' && <TrendsSection f={rf.filters} granularity={granularity} />}
      {sub === 'pipeline' && <PipelineSection f={rf.filters} />}
      {sub === 'locations' && <LocationsSection f={rf.filters} />}
      <Sheet open={adjust} onOpenChange={setAdjust} title="Make adjustments" description="Local toggles for this view.">
        {([['archived', 'Exclude archived leads'], ['novations', 'Include novations as contracts']] as const).map(([k, l]) => (
          <label key={k} className="flex items-center justify-between gap-3 rounded-lg border border-line p-3 text-xs"><span>{l}</span><input type="checkbox" checked={toggles[k]} onChange={() => setToggles((t) => ({ ...t, [k]: !t[k] }))} className="size-4 accent-[var(--brand-strong)]" /></label>
        ))}
        <Card className="text-[11px] text-muted">Simulated: these toggles are saved in this browser only.</Card>
      </Sheet>
    </>
  )
}
