import { BarChart3 } from 'lucide-react'
import { BoardPage } from '@/components/crm/BoardPage'

export default function PipelinePage() {
  return <BoardPage board="acq" title="Acquisitions" icon={BarChart3} noun="leads" />
}
