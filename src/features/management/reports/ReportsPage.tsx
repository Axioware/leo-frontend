import { useEffect } from 'react'
import { LineChart } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { PageBand } from '@/components/page/PageBand'
import { PageContainer } from '@/components/page/PageContainer'
import { DealsTab } from '@/features/management/reports/DealsTab'
import { DetailedTab } from '@/features/management/reports/DetailedTab'
import { GoalsTab } from '@/features/management/reports/GoalsTab'
import { LeadsTab } from '@/features/management/reports/LeadsTab'
import { ManagerTab } from '@/features/management/reports/ManagerTab'
import { MarketingTab } from '@/features/management/reports/MarketingTab'
import { OverviewTab } from '@/features/management/reports/OverviewTab'
import { reportTabs, ReportsNav, type ReportTab } from '@/features/management/reports/ReportsNav'
import { ScorecardsTab } from '@/features/management/reports/ScorecardsTab'
import { StagesTab } from '@/features/management/reports/StagesTab'

const tabComponents: Record<ReportTab, () => React.JSX.Element> = {
  overview: OverviewTab, detailed: DetailedTab, leads: LeadsTab, stages: StagesTab, deals: DealsTab,
  manager: ManagerTab, marketing: MarketingTab, scorecards: ScorecardsTab, goals: GoalsTab,
}

export default function ReportsPage() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('s')
  const tab: ReportTab = reportTabs.some((t) => t.value === raw) ? (raw as ReportTab) : 'overview'
  const current = reportTabs.find((t) => t.value === tab)!
  const Tab = tabComponents[tab]

  useEffect(() => {
    document.getElementById('content')?.scrollTo({ top: 0 })
  }, [tab])

  return (
    <PageContainer>
      <PageBand icon={LineChart} title="Reports" subtitle={current.subtitle} />
      <div className="flex flex-col lg:flex-row">
        <ReportsNav value={tab} onChange={(t) => setParams({ s: t })} />
        <div className="min-w-0 flex-1 space-y-5 px-4 py-5 sm:px-6"><Tab key={tab} /></div>
      </div>
    </PageContainer>
  )
}
