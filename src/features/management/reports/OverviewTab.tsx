import { overdueTaskCount } from '@/features/management/selectors/shared'
import { useTasksStore } from '@/stores/tasks.store'
import { useState } from 'react'
import { ChevronDown, Lightbulb, Star, Handshake, BarChart3 } from 'lucide-react'
import { DateRangeSelect } from '@/components/management/DateRangeSelect'
import { FunnelBars } from '@/components/management/FunnelBars'
import { MetricTable } from '@/components/management/MetricTable'
import { MetricTile } from '@/components/management/MetricTile'
import { PeriodChip } from '@/components/management/PeriodChip'
import { ProgressBar } from '@/components/management/ProgressBar'
import { SectionCard } from '@/components/management/SectionCard'
import { SubTabs } from '@/components/management/SubTabs'
import { TabHeader } from '@/components/management/TabHeader'
import { SegmentedControl } from '@/components/ui-shared/SegmentedControl'
import { FilterSelect } from '@/components/ui-shared/FilterSelect'
import { Skeleton } from '@/components/ui/skeleton'
import { useManagementQuery, useReportFilters } from '@/features/management/hooks'
import { overviewColumns } from '@/features/management/selectors/columns'
import { buildRows, type Dimension } from '@/features/management/selectors/metrics'
import { selectOverview } from '@/features/management/selectors/reports'
import { formatCurrency, formatPercent, formatRatio } from '@/lib/format'
import { formatRangeLabel } from '@/lib/date-ranges'
import { cn } from '@/lib/utils'

type Break = 'rep' | 'channel' | 'vendor' | 'team' | 'field'
const fieldOptions: { value: Dimension; label: string }[] = [
  { value: 'inspection', label: 'Inspection' }, { value: 'occupancy', label: 'Occupancy' }, { value: 'condition', label: 'Condition' },
]
const breakLabel: Record<Break, string> = { rep: 'Rep', channel: 'Channel', vendor: 'Vendor', team: 'Team', field: 'Field' }

export function OverviewTab() {
  const rf = useReportFilters({ preset: 'this-week' })
  const [basis, setBasis] = useState<'net' | 'gross'>('net')
  const [showMorning, setShowMorning] = useState(false)
  const [brk, setBrk] = useState<Break>('rep')
  const [field, setField] = useState<Dimension>('inspection')
  const dim: Dimension = brk === 'field' ? field : brk
  const label = formatRangeLabel(rf.range)

  const overview = useManagementQuery(['overview', rf.key], (d) => selectOverview(d, rf.filters))
  const rows = useManagementQuery(['overview-rows', rf.key, dim], (d) => buildRows(d, rf.filters, dim))
  const o = overview.data
  const overdueTasks = overdueTaskCount(useTasksStore((s) => s.tasks))

  return (
    <>
      <TabHeader title="How the business is doing">
        <span className="text-xs text-muted">{label}</span>
        <DateRangeSelect value={rf.rangeValue} onChange={rf.setRangeValue} />
      </TabHeader>
      {!o ? (
        <div className="space-y-5" aria-busy="true"><Skeleton className="h-16 rounded-xl" /><Skeleton className="h-72 rounded-xl" /><Skeleton className="h-56 rounded-xl" /></div>
      ) : (
        <>
          <div className="rounded-xl border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
              <span className="flex items-center gap-2 font-semibold text-orange-400"><Lightbulb className="size-4" aria-hidden /> Morning Report</span>
              <span><b className="text-danger">{o.morning.untouched}</b> untouched</span>
              <span><b className="text-danger">{overdueTasks}</b> tasks overdue</span>
              <span><b className="text-danger">{o.morning.waiting}</b> waiting on a reply</span>
              <span><b>{o.morning.appointments}</b> appointments today</span>
              <span><b>{o.morning.yesterday}</b> leads yesterday</span>
              <button type="button" aria-expanded={showMorning} onClick={() => setShowMorning((s) => !s)} className="ml-auto inline-flex items-center gap-1 text-brand">
                {showMorning ? 'Hide' : 'Show'} <ChevronDown className={cn('size-3.5 transition-transform', showMorning && 'rotate-180')} aria-hidden />
              </button>
            </div>
            {showMorning && <p className="mt-3 text-xs leading-relaxed text-muted">{o.morning.summary}</p>}
          </div>

          <SectionCard title="Acquisitions" icon={Star}>
            <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
              <div className="rounded-xl border border-line bg-paper/40 p-4">
                <div className="mb-3 flex items-center justify-between"><span className="text-eyebrow">Funnel</span><PeriodChip>This week</PeriodChip></div>
                <FunnelBars rows={o.funnel} />
              </div>
              <div className="grid content-start gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <MetricTile label="Cost / contract" value={o.funnel[5].value ? formatCurrency(o.spend / o.funnel[5].value) : '—'} footnote={`${formatCurrency(o.spend)} spent`} />
                <MetricTile label="ROAS" value={`${(o.roas ?? 0).toFixed(o.roas && o.roas < 10 ? 1 : 0)}x`} />
                <div>
                  <MetricTile label="Lead → contract" value={(basis === 'net' ? o.ltc.net : o.ltc.gross) != null ? `1:${Math.round((basis === 'net' ? o.ltc.net : o.ltc.gross)!)}` : '—'} />
                  <div className="mt-2"><SegmentedControl label="Ratio basis" value={basis} onChange={setBasis} options={[{ value: 'net', label: 'Net' }, { value: 'gross', label: 'Gross' }]} /></div>
                </div>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-3 divide-x divide-line rounded-xl border border-line text-center">
              {[[String(o.strip.activeReps), 'Active reps'], [o.strip.netPerRep != null ? o.strip.netPerRep.toFixed(1) : '—', 'Net leads / rep'], [o.strip.sentToSign != null ? formatPercent(o.strip.sentToSign) : '—', 'Sent → sign']].map(([v, l]) => (
                <div key={l} className="p-3"><div className="font-numerals !text-[28px]">{v}</div><div className="text-[11px] text-muted">{l}</div></div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Dispositions" icon={Handshake}>
            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-line bg-paper/40 p-4"><div className="mb-2 flex justify-between"><span className="text-eyebrow">Sold</span><PeriodChip>This week</PeriodChip></div><div className="font-numerals !text-[34px] text-success">{formatCurrency(o.sold.profit)}</div><p className="text-[11px] text-muted">Profit · Avg {o.sold.avg ? formatCurrency(o.sold.avg) : '—'}</p></div>
              <div className="rounded-xl border border-line bg-paper/40 p-4"><div className="mb-2 flex justify-between"><span className="text-eyebrow">Closed</span><PeriodChip>This week</PeriodChip></div><div className="font-numerals !text-[34px]">{formatCurrency(o.closed.profit)}</div><p className="text-[11px] text-muted">Profit · Revenue {formatCurrency(o.closed.revenue)} · Avg {o.closed.avg ? formatCurrency(o.closed.avg) : '—'}</p></div>
              <div className="rounded-xl border border-success/30 bg-success/5 p-4"><div className="mb-2 flex justify-between"><span className="text-eyebrow">In escrow</span><PeriodChip>Right now</PeriodChip></div><div className="font-numerals !text-[34px] text-success">{formatCurrency(o.escrow.profit)}</div><p className="text-[11px] text-muted">Profit · Revenue {formatCurrency(o.escrow.revenue)} · {o.escrow.pending} pending to close</p></div>
            </div>
            <div className="mt-4 rounded-xl border border-line bg-paper/40 p-4">
              <p className="text-eyebrow mb-3">Projected profit</p>
              <div className="space-y-3">
                {o.projected.map((p) => (
                  <div key={p.label} className="grid grid-cols-[100px_1fr_90px] items-center gap-3 text-xs"><span className="text-muted">{p.label}</span><ProgressBar value={p.value} max={Math.max(...o.projected.map((x) => x.value), 1)} label={p.label} /><span className="text-right tabular-nums">{formatCurrency(p.value)}</span></div>
                ))}
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 divide-x divide-line rounded-xl border border-line text-center lg:grid-cols-4">
              {[[o.dispoStrip.signedToClose != null ? formatPercent(o.dispoStrip.signedToClose) : '—', 'Signed → close'], [String(o.dispoStrip.activeCash), 'Active cash deals'], [String(o.dispoStrip.novationsWaiting), 'Novations waiting to list'], [String(o.dispoStrip.novationsMarket), 'Novations on market']].map(([v, l]) => (
                <div key={l} className="p-3"><div className="font-numerals !text-[28px]">{v}</div><div className="text-[11px] text-muted">{l}</div></div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Breakdown" icon={BarChart3} description="Break the figures down by" actions={brk === 'field' && <FilterSelect label="Field" value={field} onChange={(e) => setField(e.target.value as Dimension)}>{fieldOptions.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}</FilterSelect>} bodyClassName="p-0">
            <div className="px-5 pt-4 pb-3">
              <SubTabs variant="pill" label="Break the figures down by" value={brk} onChange={setBrk} tabs={(Object.keys(breakLabel) as Break[]).map((b) => ({ value: b, label: b === 'field' ? 'By field' : breakLabel[b] }))} />
            </div>
            {rows.data ? (
              <MetricTable rows={brk === 'rep' ? rows.data : rows.data.filter((r) => r.sets.newLeads.length + r.sets.contracts.length > 0 || brk !== 'field')} columns={overviewColumns} firstHeader={brk === 'field' ? fieldOptions.find((f) => f.value === field)!.label : breakLabel[brk]} presets={{ Default: overviewColumns.map((c) => c.key) }} csvName={`overview-by-${brk}`} />
            ) : <Skeleton className="m-5 h-48" />}
          </SectionCard>
        </>
      )}
      <span className="sr-only">{formatRatio(1, 1)}</span>
    </>
  )
}
