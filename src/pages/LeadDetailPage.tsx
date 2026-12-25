import { tabScrollRef } from '@/lib/tabScroll'
import { Link, useParams, useSearchParams } from 'react-router-dom'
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
 * /leads/:id. With a backend configured (API mode) lead details are not connected yet, so the demo
 * lead store is never read and no demo lead is shown. Without one, the demo page, unchanged.
 */
export default function LeadDetailPage() {
  return env.authEnabled ? <LeadDetailNotConnected /> : <DemoLeadDetailPage />
}

const backLink = 'inline-flex h-9 items-center rounded-lg border border-line bg-surface px-4 text-xs hover:bg-ink/10 focus-visible:outline-1 focus-visible:outline-brand'

function LeadDetailNotConnected() {
  return (
    <PageContainer>
      <div role="status" className="flex flex-col items-center gap-3 px-6 py-16 text-center">
        <h1 className="text-page-title">Lead detail isn't connected yet</h1>
        <p className="max-w-md text-xs text-muted">Lead details will open here once they're connected to the server. The boards show your current leads and deals.</p>
        <div className="flex gap-2">
          <Link to="/pipeline" className={backLink}>Back to Sales</Link>
          <Link to="/transactions" className={backLink}>Back to Operations</Link>
        </div>
      </div>
    </PageContainer>
  )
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
