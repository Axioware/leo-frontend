import { FileText } from 'lucide-react'
import { BoardPage } from '@/components/crm/BoardPage'

export default function TransactionsPage() {
  return <BoardPage board="dispo" title="Operations" icon={FileText} noun="deals" />
}
