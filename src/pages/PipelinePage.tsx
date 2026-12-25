import { BarChart3 } from 'lucide-react'
import { ApiBoardPage } from '@/components/crm/ApiBoardPage'
import { BoardPage } from '@/components/crm/BoardPage'
import { env } from '@/lib/env'
import { boardPageMode } from '@/lib/board-view'

export default function PipelinePage() {
  // A backend is configured: the D2.0 board. Otherwise the demo board, unchanged.
  if (boardPageMode(env.authEnabled) === 'api') return <ApiBoardPage kind="sales" title="Sales" />
  return <BoardPage board="acq" title="Sales" icon={BarChart3} noun="leads" />
}
