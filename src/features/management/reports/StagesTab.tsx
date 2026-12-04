import { InlineNumberLink } from '@/components/management/RecordsDialog'
import { MultiSelectPopover } from '@/components/management/MultiSelectPopover'
import { DateRangeSelect } from '@/components/management/DateRangeSelect'
import { SectionCard } from '@/components/management/SectionCard'
import { TabHeader } from '@/components/management/TabHeader'
import { Skeleton } from '@/components/ui/skeleton'
import { useManagementQuery, useReportFilters } from '@/features/management/hooks'
import { leadRecords } from '@/features/management/selectors/records'
import { selectStageLeads } from '@/features/management/selectors/reports'
import { acqReps } from '@/mocks/management/people'
import { acqStageGroups, dispoStageGroups } from '@/mocks/management/stages'
import type { Lead } from '@/mocks/management/types'
import { useState } from 'react'

function Board({ title, total, groups, leadsFor }: { title: string; total: number; groups: { name: string; stages: string[] }[]; leadsFor: (stage: string) => Lead[] }) {
  return (
    <SectionCard title={`${title} (${total.toLocaleString()} leads)`} eyebrow>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {groups.map((g) => (
          <div key={g.name} className="rounded-xl border border-line bg-paper/40 p-3">
            <h3 className="text-eyebrow mb-2">{g.name}</h3>
            <ul className="divide-y divide-line">
              {g.stages.map((s) => {
                const ls = leadsFor(s)
                return (
                  <li key={s} className="flex items-center justify-between py-1.5 text-xs"><span>{s}</span>
                    {ls.length ? <InlineNumberLink value={ls.length} records={() => leadRecords(`${g.name} · ${s}`, ls)} /> : <span className="text-muted-2">0</span>}</li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    </SectionCard>
  )
}

export function StagesTab() {
  const rf = useReportFilters({ preset: 'this-year' })
  const [reps, setReps] = useState<string[]>([])
  const q = useManagementQuery(['stages', rf.key, reps], (d) => selectStageLeads(d, rf.range, reps))
  const leads = q.data
  const deals = leads?.filter((l) => l.deal) ?? []
  const acqOf = (stage: string) => (leads ?? []).filter((l) => l.stage === stage)
  const dispoOf = (stage: string) => {
    if (stage === 'Canceled') return deals.filter((l) => l.deal!.status === 'cancelled')
    if (stage === 'Stuck') return deals.filter((l) => l.deal!.status === 'stuck')
    return deals.filter((l) => l.deal!.stage === stage && l.deal!.status !== 'cancelled')
  }
  return (
    <>
      <TabHeader title="Pipeline Stages" description="How many leads are in each stage right now, board by board. Click a number to see those leads.">
        <DateRangeSelect value={rf.rangeValue} onChange={rf.setRangeValue} label="Date lead created" />
        <MultiSelectPopover label="Rep" anyText="Any rep" value={reps} onChange={setReps} groups={[{ options: acqReps.map((r) => ({ id: r.id, label: r.name, sub: r.team })) }]} />
      </TabHeader>
      {!leads ? <Skeleton className="h-96 rounded-xl" /> : (
        <>
          <Board title="Acquisitions" total={leads.length} groups={acqStageGroups} leadsFor={acqOf} />
          <Board title="Dispositions" total={deals.length} groups={dispoStageGroups} leadsFor={dispoOf} />
        </>
      )}
    </>
  )
}
