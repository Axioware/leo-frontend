import { useMemo, useState } from 'react'
import { DateRangeSelect } from '@/components/management/DateRangeSelect'
import { ReportChips } from '@/components/management/FilterChips'
import { MetricTable } from '@/components/management/MetricTable'
import { ReportTable, type ReportColumn } from '@/components/management/ReportTable'
import { SectionCard } from '@/components/management/SectionCard'
import { SubTabs } from '@/components/management/SubTabs'
import { TabHeader } from '@/components/management/TabHeader'
import { SegmentedControl } from '@/components/ui-shared/SegmentedControl'
import { Skeleton } from '@/components/ui/skeleton'
import { useManagementQuery, useReportFilters } from '@/features/management/hooks'
import { dispoColumns, dispoPresets } from '@/features/management/selectors/columns'
import { buildRows, type Granularity, type Mode } from '@/features/management/selectors/metrics'
import { periodGoal, selectScorecards, type ScorecardPeriod } from '@/features/management/selectors/reports'
import { formatCurrency, formatNumber } from '@/lib/format'
import { goalDefs, resolveGoal, useGoalsStore } from '@/stores/goals.store'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

type Gran = Granularity | 'total'
type Role = 'acquisitions' | 'dispositions'

const goalValue: Record<string, (p: ScorecardPeriod) => number | null> = {
  offers: (p) => p.offers, contracts: (p) => p.contracts, calls: (p) => p.calls, contacts: (p) => p.contacts, qualified: (p) => p.qualified,
  talkMinutes: (p) => p.talkMinutes, ltcNet: (p) => p.netLtc, ltcGross: (p) => p.grossLtc,
}

export function ScorecardsTab() {
  const rf = useReportFilters({ preset: 'last-6-weeks' })
  const [gran, setGran] = useState<Gran>('weekly')
  const [role, setRole] = useState<Role>('acquisitions')
  const goals = useGoalsStore((s) => s.goals)
  const q = useManagementQuery(['scorecards', rf.key, gran], (d) => selectScorecards(d, rf.filters, gran))
  const dq = useManagementQuery(['scorecards-dispo', rf.key], (d) => buildRows(d, rf.filters, 'dispo'))
  const activeGoalKeys = goalDefs.filter((g) => goalValue[g.key] && Object.keys(goals).includes(g.key) && (goals[g.key].everyone != null || Object.values(goals[g.key].perRep).some((v) => v != null))).map((g) => g.key)

  const columnsFor = useMemo(() => (repId: string): ReportColumn<ScorecardPeriod>[] => {
    const base: ReportColumn<ScorecardPeriod>[] = [
      { key: 'week', header: gran === 'weekly' ? 'Week' : gran === 'daily' ? 'Day' : gran === 'monthly' ? 'Month' : 'Period', cell: (p) => <span className={cn(p.subtotal && 'font-bold')}>{p.label}</span>, csv: (p) => p.label },
      { key: 'leads', header: 'Leads', align: 'right', cell: (p) => p.leads || '—', csv: (p) => p.leads },
      { key: 'offers', header: 'Offers', align: 'right', cell: (p) => p.offers || '—', csv: (p) => p.offers },
      { key: 'contracts', header: 'Contracts', align: 'right', cell: (p) => p.contracts || '—', csv: (p) => p.contracts },
      { key: 'closed', header: 'Closed', align: 'right', cell: (p) => p.closed || '—', csv: (p) => p.closed },
      { key: 'profit', header: 'Profit', align: 'right', cell: (p) => (p.profit ? formatCurrency(p.profit) : '—'), csv: (p) => p.profit },
      { key: 'calls', header: 'Calls', align: 'right', cell: (p) => (p.calls ? formatNumber(p.calls) : '—'), csv: (p) => p.calls },
    ]
    const vs = activeGoalKeys.map((key): ReportColumn<ScorecardPeriod> => {
      const def = goalDefs.find((g) => g.key === key)!
      const delta = (p: ScorecardPeriod) => {
        const goal = periodGoal(goals, key, repId, rf.range, gran)
        const actual = goalValue[key](p)
        if (goal == null || actual == null) return null
        // Subtotal rows aggregate several periods; scale the monthly goal accordingly.
        const g = p.subtotal && !def.ratio ? goal * (gran === 'weekly' ? 13 : 3) : goal
        return { diff: actual - g, good: def.lowerBetter ? actual <= g : actual >= g }
      }
      return {
        key: `vs-${key}`, header: `${def.label} vs goal`, align: 'right',
        cell: (p) => { const d = delta(p); return d ? <span className={d.good ? 'text-success' : 'text-danger'}>{d.diff > 0 ? '+' : ''}{def.ratio ? d.diff.toFixed(1) : Math.round(d.diff * 10) / 10}</span> : <span className="text-muted-2">—</span> },
        csv: (p) => delta(p)?.diff ?? '',
      }
    })
    return [...base, ...vs]
  }, [activeGoalKeys, goals, gran, rf.range])

  return (
    <>
      <TabHeader title="Scorecards" description="A scorecard for each acquisitions rep, with a vs goal column for every goal set in Goals." />
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedControl<Mode> label="Timing" value={rf.filters.mode} onChange={(mode) => rf.patch({ mode })} options={[{ value: 'happened', label: 'When it happened' }, { value: 'arrived', label: 'When the lead arrived' }]} />
        <SegmentedControl<Gran> label="Granularity" value={gran} onChange={setGran} options={[{ value: 'total', label: 'Total' }, { value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }]} />
        <DateRangeSelect value={rf.rangeValue} onChange={rf.setRangeValue} />
      </div>
      <SubTabs label="Scorecard role" value={role} onChange={setRole} tabs={[{ value: 'acquisitions', label: 'Acquisitions' }, { value: 'dispositions', label: 'Dispositions' }]} />
      <div className="flex flex-wrap gap-2"><ReportChips filters={rf.filters} onChange={rf.patch} /></div>
      <p className="text-[11px] text-muted">A vs goal column appears for every number with a goal, and leaves when its goal is cleared. Set them in <Link to="/reports?s=goals" className="text-brand hover:underline">Reports → Goals</Link>.</p>
      {role === 'acquisitions' ? (
        <SectionCard title="Rep scorecards" description="One sheet per acquisitions rep, a row per period, against their own goals or Everyone's. Quarter rows add up the periods above them." bodyClassName="space-y-8 px-0 py-4">
          {!q.data ? <Skeleton className="m-5 h-64" /> : q.data.map((sc) => {
            const ltc = resolveGoal(goals, 'ltcNet', sc.repId)
            const own = goals.ltcNet?.perRep[sc.repId] != null
            const cols = columnsFor(sc.repId)
            return (
              <div key={sc.repId}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 pb-2"><h3 className="text-sm font-semibold">{sc.name}</h3><p className="text-[11px] text-muted">Goals: Net lead → contract {ltc != null ? `1:${ltc}` : '—'} ({own ? 'own' : "Everyone's"})</p></div>
                <ReportTable columns={cols} rows={sc.periods} rowKey={(p) => p.label} presets={{ Default: cols.map((c) => c.key) }} csvName={`scorecard-${sc.repId}`} maxHeight={360} rowClassName={(p) => (p.subtotal ? 'bg-brand/5 font-semibold' : undefined)} />
              </div>
            )
          })}
        </SectionCard>
      ) : (
        // TODO: dispo scorecards (per-period sheets) were not specified in detail; shows each dispo rep's total for the range.
        <SectionCard title="Dispo scorecards" bodyClassName="px-0 py-4">
          {dq.data ? <MetricTable rows={dq.data} columns={dispoColumns} firstHeader="Dispo rep" presets={dispoPresets} csvName="scorecard-dispo" /> : <Skeleton className="m-5 h-48" />}
        </SectionCard>
      )}
    </>
  )
}
