import { MessageComposer } from '@/components/comms/MessageComposer'
import { MessageList } from '@/components/comms/MessageList'
import { useSimulatedToast } from '@/components/comms/useSimulatedToast'
import { Sheet } from '@/components/ui/sheet'
import { renderMergeFields } from '@/lib/merge-fields'
import { seedDeals } from '@/mocks/comms/deal'
import { useBlastStore } from '@/stores/blast.store'
import type { Campaign } from '@/types/comms'
import { useState } from 'react'
import type { ResponseRow } from '@/components/blast/ResponsesTable'

const quick = [['Send details', 'Here are the full details and photos: {{deal_page}}'], ['Schedule showing', 'Can you do a showing at {{deal_address}} this week?']] as const
const none: never[] = []

export function ResponseThreadPanel({ row, campaign, onClose }: { row: ResponseRow | null; campaign: Campaign | undefined; onClose: () => void }) {
  const key = row ? `${row.campaignId}:${row.buyer.id}` : ''
  const events = useBlastStore((s) => s.threads[key]) ?? none
  const { sendBuyerMessage, setRecipientStatus } = useBlastStore.getState()
  const simulated = useSimulatedToast()
  const [draft, setDraft] = useState({ channel: 'text' as 'text' | 'email', text: '', subject: '' })
  const [line, setLine] = useState('line-bot')
  const deal = seedDeals.find((d) => d.id === campaign?.dealId) ?? seedDeals[0]
  if (!row) return null
  const ctx = { deal, buyer: row.buyer, repFirstName: 'Dana' }
  const send = (text: string) => { sendBuyerMessage(row.campaignId, row.buyer.id, renderMergeFields(text, ctx)); simulated('message added locally. Nothing was sent.') }
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()} title={row.buyer.name} description={`${row.buyer.company} · ${row.buyer.phone}`}>
      <div className="flex flex-wrap gap-1.5">
        {quick.map(([l, b]) => <button key={l} type="button" onClick={() => send(b)} className="rounded-full border border-line px-3 py-1 text-[11px] hover:bg-ink/10">{l}</button>)}
        <button type="button" onClick={() => setRecipientStatus(row.campaignId, row.buyer.id, 'interested')} className="rounded-full border border-success/50 px-3 py-1 text-[11px] text-success">Mark interested</button>
        <button type="button" onClick={() => setRecipientStatus(row.campaignId, row.buyer.id, 'not_interested')} className="rounded-full border border-danger/50 px-3 py-1 text-[11px] text-danger">Not interested</button>
      </div>
      <div className="-mx-5 flex min-h-0 flex-1 flex-col border-t border-line"><MessageList events={events} contactName={row.buyer.name} />
        <MessageComposer contactName={row.buyer.name} phone={row.buyer.phone} email={row.buyer.email} lineId={line} onLineChange={setLine} draft={draft} onDraft={(p) => setDraft((d) => ({ ...d, ...p }))} onSend={(m) => { sendBuyerMessage(row.campaignId, row.buyer.id, m.body); setDraft((d) => ({ ...d, text: '', subject: '' })) }} context={ctx} templates={useBlastStore.getState().templates.filter((t) => t.channel === 'text')} /></div>
    </Sheet>
  )
}
