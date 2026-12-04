import type { LucideIcon } from 'lucide-react'
import { Construction } from 'lucide-react'
import { EmptyState } from '@/components/ui-shared/EmptyState'
import { Card } from '@/components/ui-shared/Card'
import { PageBand } from '@/components/page/PageBand'
import { PageBody } from '@/components/page/PageBody'
import { PageContainer } from '@/components/page/PageContainer'

interface PlaceholderPageProps {
  title: string
  subtitle?: string
  icon?: LucideIcon
}

export function PlaceholderPage({ title, subtitle, icon = Construction }: PlaceholderPageProps) {
  return (
    <PageContainer>
      <PageBand title={title} subtitle={subtitle} />
      <PageBody>
        <Card>
          <EmptyState icon={icon} title={`${title} is empty`} description="Nothing to show here yet." />
        </Card>
      </PageBody>
    </PageContainer>
  )
}
