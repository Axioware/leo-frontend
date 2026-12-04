import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDirectoryStore } from '@/stores/directory.store'
import { Megaphone, MoreHorizontal } from 'lucide-react'
import { BlastTabs, type BlastTab } from '@/components/blast/BlastTabs'
import { FollowUpsTab } from '@/components/blast/FollowUpsTab'
import { ResponsesTab } from '@/components/blast/ResponsesTab'
import { SendBlastTab } from '@/components/blast/SendBlastTab'
import { TemplatesTab } from '@/components/blast/TemplatesTab'
import { SimulatedBadge } from '@/components/comms/SimulatedBadge'
import { PageBand } from '@/components/page/PageBand'
import { PageBody } from '@/components/page/PageBody'
import { PageContainer } from '@/components/page/PageContainer'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useBlastStore } from '@/stores/blast.store'

export default function BuyerBlastPage() {
  const [tab, setTab] = useState<BlastTab>('send')
  const navigate = useNavigate()
  const { devClear, selectCampaign } = useBlastStore.getState()
  const { clearBuyers, reseed: seedBuyers } = useDirectoryStore.getState()
  const dev = 'rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5'
  return (
    <PageContainer>
      <PageBand icon={Megaphone} title="Buyer Blast" subtitle="Pitch one deal to your cash-buyer list, then work whoever answers" actions={
        <>
          <SimulatedBadge />
          <Popover><PopoverTrigger aria-label="Demo data menu" className="flex size-8 items-center justify-center rounded-lg border border-line text-muted hover:text-ink"><MoreHorizontal className="size-4" aria-hidden /></PopoverTrigger>
            <PopoverContent align="end" className="w-52 gap-0 border border-line bg-surface p-1">
              <p className="text-eyebrow px-2 py-1">Demo data</p>
              <button type="button" className={dev} onClick={clearBuyers}>Clear buyers (demo)</button><button type="button" className={dev} onClick={seedBuyers}>Re-seed buyers</button>
              <button type="button" className={dev} onClick={() => devClear('campaigns')}>Clear campaigns</button><button type="button" className={dev} onClick={() => devClear('templates')}>Clear templates</button><button type="button" className={dev} onClick={() => devClear('followUps')}>Clear follow-ups</button>
            </PopoverContent></Popover>
        </>
      } />
      <PageBody>
        <BlastTabs value={tab} onChange={setTab} />
        {tab === 'send' && <SendBlastTab onSent={(id) => { selectCampaign(id); setTab('responses') }} onDatabase={() => navigate('/database')} />}
        {tab === 'responses' && <ResponsesTab />}
        {tab === 'templates' && <TemplatesTab />}
        {tab === 'followups' && <FollowUpsTab />}
      </PageBody>
    </PageContainer>
  )
}
