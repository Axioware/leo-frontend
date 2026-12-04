import { useMemo, useState } from 'react'
import { MessageSquareText } from 'lucide-react'
import { CampaignCard } from '@/components/blast/CampaignCard'
import { BuyerEmptyState } from '@/components/blast/BuyerEmptyState'
import { ResponseThreadPanel } from '@/components/blast/ResponseThreadPanel'
import { ResponsesTable, type ResponseRow } from '@/components/blast/ResponsesTable'
import { statusLabel } from '@/components/blast/status'
import { useBlastStore } from '@/stores/blast.store'
import { cn } from '@/lib/utils'
import type { RecipientStatus } from '@/types/comms'

export function ResponsesTab() {
  const campaigns = useBlastStore((s) => s.campaigns)
  const buyers = useBlastStore((s) => s.buyers)
  const selectedId = useBlastStore((s) => s.selectedCampaignId)
  const { selectCampaign } = useBlastStore.getState()
  const [status, setStatus] = useState<RecipientStatus | null>(null)
  const [open, setOpen] = useState<ResponseRow | null>(null)

  const rows = useMemo<ResponseRow[]>(() => campaigns.filter((c) => !selectedId || c.id === selectedId).flatMap((c) => c.recipients
    .filter((r) => !status || r.status === status)
    .map((r) => ({ campaignId: c.id, recipient: r, buyer: buyers.find((b) => b.id === r.buyerId) }))
    .filter((x): x is ResponseRow => !!x.buyer)), [campaigns, buyers, selectedId, status])

  if (campaigns.length === 0) return <BuyerEmptyState icon={MessageSquareText} title="Nothing blasted yet." description="Send one and every buyer who got it lands here." />
  const fresh = open ? { ...open, recipient: campaigns.find((c) => c.id === open.campaignId)?.recipients.find((r) => r.buyerId === open.buyer.id) ?? open.recipient } : null
  return (
    <div className="space-y-4">
      <div className="flex gap-3 overflow-x-auto pb-1" role="group" aria-label="Campaigns">
        {campaigns.map((c) => <CampaignCard key={c.id} campaign={c} selected={selectedId === c.id} onSelect={() => selectCampaign(selectedId === c.id ? null : c.id)} />)}
      </div>
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Status filter">
        <button type="button" aria-pressed={status === null} onClick={() => setStatus(null)} className={cn('rounded-full px-3 py-1 text-[11px]', status === null ? 'bg-brand/15 text-brand' : 'bg-ink/5 text-muted')}>All</button>
        {(Object.keys(statusLabel) as RecipientStatus[]).map((s) => <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(status === s ? null : s)} className={cn('rounded-full px-3 py-1 text-[11px]', status === s ? 'bg-brand/15 text-brand' : 'bg-ink/5 text-muted')}>{statusLabel[s]}</button>)}
        <span className="ml-auto text-[11px] text-muted">{rows.length} buyers</span>
      </div>
      <ResponsesTable rows={rows} onOpen={setOpen} />
      <ResponseThreadPanel row={fresh} campaign={campaigns.find((c) => c.id === fresh?.campaignId)} onClose={() => setOpen(null)} />
    </div>
  )
}
