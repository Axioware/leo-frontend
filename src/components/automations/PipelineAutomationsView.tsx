import { PreDispoHoldView } from '@/components/automations/PreDispoHoldView'
import { ReportingMetricsView } from '@/components/automations/ReportingMetricsView'
import { SellerFollowUpView } from '@/components/automations/SellerFollowUpView'
import { StageAutomationsView } from '@/components/automations/StageAutomationsView'
import { TimeRulesView } from '@/components/automations/TimeRulesView'

export function PipelineAutomationsView({ sub }: { sub: string }) {
  switch (sub) {
    case 'stages': return <StageAutomationsView />
    case 'time-rules': return <TimeRulesView />
    case 'pre-dispo': return <PreDispoHoldView />
    case 'metrics': return <ReportingMetricsView />
    default: return <SellerFollowUpView />
  }
}
