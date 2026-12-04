import { tabScrollRef } from '@/lib/tabScroll'
import { useEffect, useMemo, useState } from 'react'
import { Inbox as InboxIcon, Mail, MessageSquare, PhoneCall, Sparkles, UserRound } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { CallRecentRow } from '@/components/comms/CallRecentRow'
import { ConversationList } from '@/components/comms/ConversationList'
import { ConversationListHeader } from '@/components/comms/ConversationListHeader'
import { InboxThreadView } from '@/components/comms/InboxThreadView'
import { MailList, MailThreadPane } from '@/components/comms/MailPane'
import { PageBand } from '@/components/page/PageBand'
import { PageContainer } from '@/components/page/PageContainer'
import { SegmentedControl } from '@/components/ui-shared/SegmentedControl'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { visibleThreads } from '@/lib/inbox'
import { CURRENT_COMMS_USER } from '@/mocks/comms/lines'
import { useCommsStore } from '@/stores/comms.store'
import { cn } from '@/lib/utils'
import type { InboxScope, InboxTab } from '@/types/comms'

const tabs: { id: InboxTab; label: string; icon: typeof InboxIcon }[] = [
  { id: 'inbox', label: 'Inbox', icon: MessageSquare }, { id: 'unsaved', label: 'Unsaved', icon: UserRound }, { id: 'calls', label: 'Calls', icon: PhoneCall }, { id: 'mail', label: 'Mail', icon: Mail },
]

export default function InboxPage() {
  const [params, setParams] = useSearchParams()
  const store = useCommsStore()
  const { setTab, setScope, setSmart, markRead, ensureThread, startCall } = useCommsStore.getState()
  const mobile = useMediaQuery('(max-width: 767px)')
  const [mailId, setMailId] = useState<string | null>(null)
  const threadId = params.get('thread')

  // Softphone "SMS": /inbox?new=<phone> opens (or creates) an unsaved thread.
  const newPhone = params.get('new')
  useEffect(() => {
    if (!newPhone) return
    const id = ensureThread(newPhone)
    setTab('unsaved'); setScope('team')
    setParams({ thread: id }, { replace: true })
  }, [newPhone, ensureThread, setTab, setScope, setParams])

  const list = useMemo(() => visibleThreads({ threads: store.threads, events: store.events, tab: store.tab === 'calls' || store.tab === 'mail' ? 'inbox' : store.tab, scope: store.scope, search: store.search, sort: store.sort, filters: store.filters, saved: store.savedFilters }), [store.threads, store.events, store.tab, store.scope, store.search, store.sort, store.filters, store.savedFilters])
  const unread = list.reduce((s, t) => s + t.unread, 0)
  const selected = store.threads.find((t) => t.id === threadId) ?? null
  const select = (id: string) => { markRead(id); setParams({ thread: id }, { replace: true }) }
  const calls = store.calls.filter((c) => store.scope === 'team' || c.byId === CURRENT_COMMS_USER)
  const showThreadOnly = mobile && (selected || (store.tab === 'mail' && mailId))

  return (
    <PageContainer>
      <PageBand icon={InboxIcon} title="Inbox" subtitle={store.tab === 'mail' ? `${store.emails.length} emails` : store.tab === 'calls' ? `${calls.length} calls` : `${list.length} conversations · ${unread} unread`} />
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-2.5 sm:px-6">
        <div ref={tabScrollRef} role="tablist" aria-label="Inbox sections" className="flex flex-wrap gap-1">
          {tabs.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={store.tab === t.id} onClick={() => setTab(t.id)} className={cn('inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium', store.tab === t.id ? 'bg-brand-strong text-white' : 'text-muted hover:text-ink')}><t.icon className="size-3.5" aria-hidden />{t.label}</button>
          ))}
        </div>
        <span className="h-5 w-px bg-line" aria-hidden />
        <SegmentedControl<InboxScope> label="Whose conversations" value={store.scope} onChange={setScope} options={[{ value: 'mine', label: 'Mine' }, { value: 'team', label: 'All team' }]} />
        <button type="button" aria-pressed={store.smart} onClick={() => setSmart(!store.smart)} className={cn('inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs', store.smart ? 'border-violet-500/60 bg-violet-500/20 text-violet-200' : 'border-line bg-surface text-muted hover:text-ink')}><Sparkles className="size-3.5" aria-hidden />Smart</button>
      </div>
      <div className="flex h-[calc(100vh-52px-170px)] min-h-[480px]">
        {!showThreadOnly && (
          <aside aria-label="Conversation list" className="flex w-full shrink-0 flex-col border-r border-line md:w-[280px] xl:w-[320px]">
            {store.tab !== 'calls' && store.tab !== 'mail' && <ConversationListHeader />}
            {store.tab === 'mail' ? <MailList selected={mailId} onSelect={setMailId} /> : store.tab === 'calls' ? (
              <ul className="min-h-0 flex-1 overflow-y-auto">{calls.length === 0 && <li className="p-6 text-center text-xs text-muted">No calls.</li>}{calls.map((c) => (
                <CallRecentRow key={c.id} call={c} onSelect={() => c.threadId && select(c.threadId)} onCall={() => startCall({ name: c.name, phone: c.phone, lineId: 'line-blake', threadId: c.threadId, leadId: c.leadId, byDialer: false })} />
              ))}</ul>
            ) : <ConversationList threads={list} selectedId={threadId} onSelect={select} scope={store.scope} />}
          </aside>
        )}
        {(!mobile || showThreadOnly) && (
          <section aria-label="Conversation" className="flex min-w-0 flex-1 flex-col bg-paper">
            {store.tab === 'mail' ? <MailThreadPane id={mailId} /> : selected ? <InboxThreadView key={selected.id} thread={selected} onBack={mobile ? () => setParams({}, { replace: true }) : undefined} /> : <p className="m-auto text-xs text-muted">Select a conversation to read it.</p>}
          </section>
        )}
      </div>
    </PageContainer>
  )
}
