import { useState } from 'react'
import { DateRangeSelect } from '@/components/management/DateRangeSelect'
import { ChannelVendorChip } from '@/components/management/FilterChips'
import { PageBand } from '@/components/page/PageBand'
import { PageBody } from '@/components/page/PageBody'
import { PageContainer } from '@/components/page/PageContainer'
import { FilterSelect } from '@/components/ui-shared/FilterSelect'
import { AcquisitionsBoard, DispositionsBoard, KpiRow, LeaderboardFootnote, LeaderboardSkeleton, PipelineCard } from '@/features/management/leaderboard/LeaderboardView'
import { useManagementQuery, useReportFilters } from '@/features/management/hooks'
import { roleFilterOptions, selectLeaderboard } from '@/features/management/selectors/leaderboard'
import { formatRangeLabel, isCurrentMonth } from '@/lib/date-ranges'
import { DEMO_NOW } from '@/mocks/now'
import { useGoalsStore } from '@/stores/goals.store'
import { useUiStore } from '@/stores/ui.store'
import { format } from 'date-fns'

export default function LeaderboardPage() {
  const rf = useReportFilters({ preset: 'this-month' })
  const [role, setRole] = useState('everyone')
  const [basis, setBasis] = useState<'net' | 'gross'>('net')
  const target = useGoalsStore((s) => s.goals.contracts?.everyone ?? 6)
  const setTeamTarget = useGoalsStore((s) => s.setTeamTarget)
  const presentation = useUiStore((s) => s.presentationMode)
  const query = useManagementQuery(['leaderboard', rf.key, role, target, basis], (d) => selectLeaderboard(d, rf.filters, role, target, basis))
  const live = isCurrentMonth(rf.range)
  const data = query.data

  return (
    <PageContainer>
      <PageBand
        logo={!presentation}
        title="Leaderboard"
        subtitle={live ? `${format(DEMO_NOW, 'MMMM')}, updated live` : formatRangeLabel(rf.range)}
        showStatus={live}
        actions={
          <>
            <DateRangeSelect value={rf.rangeValue} onChange={rf.setRangeValue} />
            <FilterSelect label="Filter the boards by role, team or rep" value={role} onChange={(e) => setRole(e.target.value)}>
              {roleFilterOptions().map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </FilterSelect>
            <ChannelVendorChip filters={rf.filters} onChange={rf.patch} accent />
          </>
        }
      />
      <PageBody className="@container">
        {!data ? (
          <LeaderboardSkeleton />
        ) : (
          <>
            <KpiRow data={data} range={rf.range} monthlyTarget={target} onTarget={(n) => setTeamTarget('contracts', n)} basis={basis} onBasis={setBasis} />
            <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 @min-[1040px]:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
              <div className="min-w-0 space-y-4">
                {data.visible.acq && <AcquisitionsBoard rows={data.acq} range={rf.range} />}
                {data.visible.dispo && <DispositionsBoard rows={data.dispo} range={rf.range} />}
              </div>
              <PipelineCard p={data.pipeline} />
            </div>
            <LeaderboardFootnote />
          </>
        )}
      </PageBody>
    </PageContainer>
  )
}
