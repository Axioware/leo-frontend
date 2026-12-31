import { tabScrollRef } from '@/lib/tabScroll'
import { useParams, useSearchParams } from 'react-router-dom'
import { ApiLeadDetail } from '@/components/lead/ApiLeadDetail'
import { ConversationTab } from '@/components/lead/ConversationTab'
import { DealTab } from '@/components/lead/DealTab'
import { LeadHeader } from '@/components/lead/LeadHeader'
import { StatusBar } from '@/components/lead/StatusBar'
import { ToolsTab } from '@/components/lead/ToolsTab'
import { PageContainer } from '@/components/page/PageContainer'
import { EmptyState } from '@/components/ui-shared/EmptyState'
import { openTasks } from '@/lib/crm'
import { env } from '@/lib/env'
import { useCrmStore } from '@/stores/crm.store'
import { cn } from '@/lib/utils'

const tabs = [{ id: 'deal', label: 'Deal' }, { id: 'conversation', label: 'Conversation' }, { id: 'tools', label: 'Tools' }] as const

/**
 * /leads/:id. With a backend configured (API mode) the lead is read from the server (D1a-1) and the
 * demo lead store is never read. Without one, the demo page, unchanged.
 */
export default function LeadDetailPage() {
  return env.authEnabled ? <ApiLeadDetail /> : <DemoLeadDetailPage />
}

function DemoLeadDetailPage() {
  const { id } = useParams()
  const lead = useCrmStore((s) => s.leads.find((l) => l.id === id))
  const [params, setParams] = useSearchParams()
  const tab = (tabs.find((t) => t.id === params.get('tab'))?.id ?? 'conversation') as (typeof tabs)[number]['id']
  if (!lead) return <PageContainer><div className="p-10"><EmptyState title="Lead not found" description="It may have been deleted. Use Reset demo data on /dev/design to restore the seed." /></div></PageContainer>
  return (
    <PageContainer>
      <LeadHeader lead={lead} />
      <div className="mx-auto max-w-[1040px] space-y-4 px-4 py-4 sm:px-6">
        <div ref={tabScrollRef} role="tablist" aria-label="Lead sections" className="inline-flex rounded-xl border border-line bg-surface p-1">
          {tabs.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setParams((p) => { p.set('tab', t.id); return p }, { replace: true })} className={cn('rounded-lg px-5 py-1.5 text-xs font-medium', tab === t.id ? 'bg-brand-strong text-white' : 'text-muted hover:text-ink')}>
              {t.label}{t.id === 'tools' && openTasks(lead).length > 0 && <span className="ml-1.5 rounded-full bg-danger px-1.5 text-[10px] text-white">{openTasks(lead).length}</span>}
            </button>
          ))}
        </div>
        <StatusBar lead={lead} />
        {tab === 'deal' && <DealTab lead={lead} />}
        {tab === 'conversation' && <ConversationTab lead={lead} />}
        {tab === 'tools' && <ToolsTab lead={lead} />}
      </div>
    </PageContainer>
  )
}
