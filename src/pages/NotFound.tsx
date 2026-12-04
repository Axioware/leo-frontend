import { SearchX } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageBand } from '@/components/page/PageBand'
import { PageBody } from '@/components/page/PageBody'
import { PageContainer } from '@/components/page/PageContainer'
import { EmptyState } from '@/components/ui-shared/EmptyState'

export function NotFound() {
  return (
    <PageContainer>
      <PageBand icon={SearchX} title="Page not found" subtitle="That address doesn't exist in Atlas." />
      <PageBody>
        <EmptyState icon={SearchX} title="We couldn't find that page" description="It may have moved, or the link may be mistyped." />
        <div className="text-center"><Link to="/leaderboard" className="inline-flex h-9 items-center rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">Back to Leaderboard</Link></div>
      </PageBody>
    </PageContainer>
  )
}
