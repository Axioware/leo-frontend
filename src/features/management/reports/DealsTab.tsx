import { useState } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { format } from 'date-fns'
import { MultiSelectPopover } from '@/components/management/MultiSelectPopover'
import { ReportTable, type ReportColumn } from '@/components/management/ReportTable'
import { SectionCard } from '@/components/management/SectionCard'
import { TabHeader } from '@/components/management/TabHeader'
import { FilterSelect } from '@/components/ui-shared/FilterSelect'
import { Skeleton } from '@/components/ui/skeleton'
import { useManagementQuery } from '@/features/management/hooks'
import { dayDelta, selectDeals, type DealSort } from '@/features/management/selectors/reports'
import { dispoReps, acqReps, personName } from '@/mocks/management/people'
import { dispoStageGroups } from '@/mocks/management/stages'
import type { Lead } from '@/mocks/management/types'
import { pluralize } from '@/lib/format'

const stageList = dispoStageGroups[0].stages

export function DealsTab() {
  const [sort, setSort] = useState<DealSort>('closing')
  const [asc, setAsc] = useState(true)
  const [whose, setWhose] = useState<string[]>([])
  const q = useManagementQuery(['deals', sort, asc, whose], (d) => selectDeals(d, sort, asc, whose))
  const total = q.data?.reduce((a, g) => a + g.leads.length, 0) ?? 0

  const cols: ReportColumn<Lead>[] = [
    { key: 'property', header: 'Property', cell: (l) => <div><div>{l.address}, {l.city}</div><div className="text-[10px] text-muted">{l.name}</div></div>, csv: (l) => l.address },
    { key: 'dispo', header: 'Operations', cell: (l) => personName(l.deal!.dispoRepId), csv: (l) => personName(l.deal!.dispoRepId) },
    { key: 'tc', header: 'TC', cell: (l) => personName(l.deal!.tcId), csv: (l) => personName(l.deal!.tcId) },
    { key: 'stage', header: 'Stage', cell: (l) => l.deal!.stage, csv: (l) => l.deal!.stage },
    { key: 'process', header: 'Process', cell: (l) => <span className="text-muted">{l.deal!.dealType ?? '—'}</span>, csv: (l) => l.deal!.dealType ?? '' },
    {
      key: 'closes', header: 'Closes',
      cell: (l) => { const dd = dayDelta(l.deal!.closeDate); return <span>{format(new Date(l.deal!.closeDate), 'MMM d')} {dd < 0 ? <span className="text-danger">{Math.abs(dd)}d past</span> : <span className="text-muted">in {dd}d</span>}</span> },
      csv: (l) => format(new Date(l.deal!.closeDate), 'yyyy-MM-dd'),
    },
    { key: 'done', header: 'Done', align: 'right', cell: (l) => `${Math.round(((stageList.indexOf(l.deal!.stage) + 1) / stageList.length) * 100)}%`, csv: (l) => l.deal!.stage },
  ]

  return (
    <>
      <TabHeader title="Active Deals">
        <FilterSelect label="Sort deals by" value={sort} onChange={(e) => setSort(e.target.value as DealSort)}>
          <option value="closing">Closing date</option><option value="stage">Stage</option><option value="dispo">Operations rep</option><option value="price">Price</option>
        </FilterSelect>
        <button type="button" onClick={() => setAsc((a) => !a)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10" aria-label={asc ? 'Ascending' : 'Descending'}>
          {asc ? <ArrowUp className="size-3.5" aria-hidden /> : <ArrowDown className="size-3.5" aria-hidden />}{asc ? 'Ascending' : 'Descending'}
        </button>
        <MultiSelectPopover label="Whose" anyText="Anyone's deals" value={whose} onChange={setWhose} groups={[{ title: 'Operations', options: dispoReps.map((r) => ({ id: r.id, label: r.name })) }, { title: 'Sales', options: acqReps.map((r) => ({ id: r.id, label: r.name })) }]} />
      </TabHeader>
      {!q.data ? <Skeleton className="h-80 rounded-xl" /> : (
        <>
          <p className="text-sm font-medium">{pluralize(total, 'deal')} under contract</p>
          {q.data.length === 0 && <p className="text-xs text-muted">No deals match.</p>}
          {q.data.map((g) => (
            <SectionCard key={g.type} title={`${g.type} · ${pluralize(g.leads.length, 'deal')}`} bodyClassName="px-0 py-3">
              {g.type === 'No deal type' && <p className="px-5 pb-3 text-[11px] text-muted">No TC checklist is assigned to these deals; add one in Settings → Deals → TC Checklists and its steps become columns here.</p>}
              <ReportTable columns={cols} rows={g.leads} rowKey={(l) => l.id} toolbar={false} maxHeight={420} />
            </SectionCard>
          ))}
        </>
      )}
    </>
  )
}
