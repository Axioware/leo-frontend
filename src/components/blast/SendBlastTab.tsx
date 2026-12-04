import { useMemo, useState } from 'react'
import { Users } from 'lucide-react'
import { BlastComposer } from '@/components/blast/BlastComposer'
import { BlastPreviewDialog } from '@/components/blast/BlastPreviewDialog'
import { BuyerEmptyState } from '@/components/blast/BuyerEmptyState'
import { BuyerFilterBar, emptyBuyerFilters, type BuyerFilters } from '@/components/blast/BuyerFilterBar'
import { BuyerSelectionTable } from '@/components/blast/BuyerSelectionTable'
import { DealPicker } from '@/components/blast/DealPicker'
import { FollowUpForm } from '@/components/blast/FollowUpForm'
import { RecipientSummaryBar } from '@/components/blast/RecipientSummaryBar'
import { useSimulatedToast } from '@/components/comms/useSimulatedToast'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { seedDeals } from '@/mocks/comms/deal'
import { DEMO_NOW } from '@/mocks/now'
import { useBlastStore } from '@/stores/blast.store'
import { useUiStore } from '@/stores/ui.store'

const step = (n: number, t: string) => <h2 className="mb-2 text-sm font-semibold"><span className="mr-1.5 text-brand">{n} ·</span>{t}</h2>

export function SendBlastTab({ onSent, onDatabase }: { onSent: (campaignId: string) => void; onDatabase: () => void }) {
  const buyers = useBlastStore((s) => s.buyers)
  const templates = useBlastStore((s) => s.templates)
  const followUps = useBlastStore((s) => s.followUps)
  const { createCampaign, saveFollowUp } = useBlastStore.getState()
  const simulated = useSimulatedToast()
  const toast = useUiStore((s) => s.showToast)
  const [dealId, setDealId] = useState<string | null>(null)
  const [filters, setFilters] = useState<BuyerFilters>(emptyBuyerFilters)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [msg, setMsg] = useState<{ channel: 'text' | 'email'; subject: string; body: string; followUpId: string | null }>({ channel: 'text', subject: '', body: '', followUpId: null })
  const [preview, setPreview] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [buildFu, setBuildFu] = useState(false)

  const shown = useMemo(() => buyers.filter((b) => {
    const q = filters.search.trim().toLowerCase()
    if (q && !`${b.name} ${b.company}`.toLowerCase().includes(q)) return false
    if (filters.types.length && !filters.types.includes(b.type)) return false
    if (filters.markets.length && !b.markets.some((m) => filters.markets.includes(m))) return false
    if (filters.tags.length && !b.tags.some((t) => filters.tags.includes(t))) return false
    if (filters.maxPrice && b.maxPrice < filters.maxPrice) return false
    if (filters.optedInOnly && !b.optedIn) return false
    if (filters.stale === 'never' && b.lastBlastedAt) return false
    if (filters.stale === '14d' && b.lastBlastedAt && DEMO_NOW.getTime() - b.lastBlastedAt < 14 * 86_400_000) return false
    return true
  }), [buyers, filters])

  if (buyers.length === 0) return <BuyerEmptyState icon={Users} title="No buyers yet." description="Build your cash-buyer list first, then blast them your next deal." action={{ label: 'Add buyers in the Database →', onClick: onDatabase }} />

  const deal = seedDeals.find((d) => d.id === dealId) ?? null
  const picked = buyers.filter((b) => selected.has(b.id))
  const context = { deal: deal ?? seedDeals[0], buyer: picked[0] ?? buyers[0], repFirstName: 'Dana' }
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const canSend = !!deal && picked.length > 0 && msg.body.trim().length > 0 && (msg.channel === 'text' || msg.subject.trim().length > 0)
  const send = () => {
    if (!deal) return
    const id = createCampaign({ dealId: deal.id, buyerIds: picked.map((b) => b.id), channel: msg.channel, subject: msg.channel === 'email' ? msg.subject : undefined, body: msg.body, followUpId: msg.followUpId })
    setConfirm(false); simulated('blast queued locally. Nothing was sent.'); onSent(id)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
      <div className="space-y-6">
        <section aria-label="Pick the deal">{step(1, 'Pick the deal')}<DealPicker dealId={dealId} onChange={setDealId} /></section>
        <section aria-label="Write the message">{step(3, 'Write the message')}
          <BlastComposer templates={templates} followUps={followUps} channel={msg.channel} subject={msg.subject} body={msg.body} followUpId={msg.followUpId} context={context} onChange={(p) => setMsg((m) => ({ ...m, ...p }))} onPreview={() => setPreview(true)} onBuildFollowUp={() => setBuildFu(true)} />
          {buildFu && <div className="mt-3"><FollowUpForm context={context} onCancel={() => setBuildFu(false)} onSave={(f) => { const id = saveFollowUp(f); setMsg((m) => ({ ...m, followUpId: id })); setBuildFu(false); toast('Follow-up saved') }} /></div>}
        </section>
      </div>
      <section aria-label="Pick your buyers" className="space-y-3">{step(2, 'Pick your buyers')}
        <BuyerFilterBar value={filters} onChange={(p) => setFilters((f) => ({ ...f, ...p }))} markets={[...new Set(buyers.flatMap((b) => b.markets))]} tags={[...new Set(buyers.flatMap((b) => b.tags))]} />
        <RecipientSummaryBar selected={picked.length} texts={picked.filter((b) => b.optedIn).length} emails={picked.length} onAll={() => setSelected(new Set(shown.filter((b) => b.optedIn).map((b) => b.id)))} onNone={() => setSelected(new Set())} />
        <BuyerSelectionTable buyers={shown} selected={selected} onToggle={toggle} />
      </section>
      <div className="sticky bottom-0 z-20 -mx-4 flex items-center justify-end gap-3 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur lg:col-span-2 md:-mx-6 md:px-6">
        {!canSend && <span className="mr-auto text-[11px] text-muted">Pick a deal, at least one buyer and write a message.</span>}
        <button type="button" disabled={!canSend} onClick={() => setConfirm(true)} className="h-10 rounded-xl bg-brand-strong px-5 text-sm font-semibold text-white disabled:opacity-40">Send blast</button>
      </div>
      <BlastPreviewDialog open={preview} onOpenChange={setPreview} deal={deal ?? seedDeals[0]} buyer={picked[0] ?? buyers[0]} channel={msg.channel} subject={msg.subject} body={msg.body} />
      <Dialog open={confirm} onOpenChange={setConfirm}><DialogContent className="sm:max-w-sm"><DialogTitle>Send this blast?</DialogTitle><DialogDescription>Simulated send to {picked.length} buyers. Nothing will actually be sent.</DialogDescription>
        <div className="flex justify-end gap-2"><button type="button" onClick={() => setConfirm(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button><button type="button" onClick={send} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">Send (simulated)</button></div></DialogContent></Dialog>
    </div>
  )
}
