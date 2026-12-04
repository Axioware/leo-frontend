import { tabScrollRef } from '@/lib/tabScroll'
import { useState } from 'react'
import { PhoneCall } from 'lucide-react'
import { SimulatedBadge } from '@/components/comms/SimulatedBadge'
import { useSimulatedToast } from '@/components/comms/useSimulatedToast'
import { dialerStats, statsSubtitle } from '@/components/dialer/DialerStatsBand'
import { DialerFooterBar } from '@/components/dialer/DialerFooterBar'
import { DialerHistoryTab } from '@/components/dialer/DialerHistoryTab'
import { DialerListsTab } from '@/components/dialer/DialerListsTab'
import { HowToCallCard } from '@/components/dialer/HowToCallCard'
import { LiveSessionPanel } from '@/components/dialer/LiveSessionPanel'
import { PickUpCard } from '@/components/dialer/PickUpCard'
import { QueuePreviewCard } from '@/components/dialer/QueuePreviewCard'
import { WhatToCallCard } from '@/components/dialer/WhatToCallCard'
import { useDialerPreview } from '@/components/dialer/useDialerPreview'
import { PageBand } from '@/components/page/PageBand'
import { PageContainer } from '@/components/page/PageContainer'
import { pipelines } from '@/mocks/crm/pipelines'
import { useDialerStore } from '@/stores/dialer.store'
import { cn } from '@/lib/utils'

type Tab = 'dial' | 'lists' | 'history'

export default function DialerPage() {
  const [tab, setTab] = useState<Tab>('dial')
  const sessions = useDialerStore((s) => s.sessions)
  const live = useDialerStore((s) => s.live)
  const config = useDialerStore((s) => s.config)
  const { start, loadList, setConfig } = useDialerStore.getState()
  const preview = useDialerPreview()
  const simulated = useSimulatedToast()
  const valid = !!config.board && config.stages.length > 0

  const begin = () => {
    const name = config.listId ? useDialerStore.getState().lists.find((l) => l.id === config.listId)?.name ?? 'List' : pipelines.find((p) => p.id === config.board)?.name ?? 'Board'
    start(preview.queue.map((l) => l.id), name)
    simulated('session started. No calls are placed.')
  }

  return (
    <PageContainer>
      <PageBand icon={PhoneCall} title="Dialer" subtitle={statsSubtitle(dialerStats(sessions, live))} actions={<SimulatedBadge />} />
      <div className="flex gap-1 border-b border-line px-4 sm:px-6" ref={tabScrollRef} role="tablist" aria-label="Dialer sections">
        {([['dial', 'Dial'], ['lists', 'Lists'], ['history', 'History']] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn('-mb-px border-b-2 px-4 py-2.5 text-xs font-medium', tab === id ? 'border-brand text-ink' : 'border-transparent text-muted hover:text-ink')}>{label}</button>
        ))}
      </div>
      <div className="px-4 py-5 md:px-6">
        {tab === 'dial' && (live ? <div className="mx-auto max-w-[680px]"><LiveSessionPanel /></div> : (
          <div className="mx-auto max-w-[680px] space-y-4">
            <WhatToCallCard /><HowToCallCard /><PickUpCard /><QueuePreviewCard />
            <DialerFooterBar valid={valid} onStart={begin} />
          </div>
        ))}
        {tab === 'lists' && <DialerListsTab onDial={(id) => { if (id) loadList(id); else setConfig({ listId: null }); setTab('dial') }} />}
        {tab === 'history' && <DialerHistoryTab />}
      </div>
    </PageContainer>
  )
}
