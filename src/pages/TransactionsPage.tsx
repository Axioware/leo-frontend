import { FileText } from 'lucide-react'
import { BoardPage } from '@/components/crm/BoardPage'

export default function TransactionsPage() {
  return <BoardPage board="dispo" title="Dispositions" icon={FileText} noun="deals" />
}
