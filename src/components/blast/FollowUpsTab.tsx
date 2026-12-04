import { useState } from 'react'
import { Repeat } from 'lucide-react'
import { BuyerEmptyState } from '@/components/blast/BuyerEmptyState'
import { FollowUpCard } from '@/components/blast/FollowUpCard'
import { FollowUpForm } from '@/components/blast/FollowUpForm'
import { seedDeals } from '@/mocks/comms/deal'
import { useBlastStore } from '@/stores/blast.store'
import { useUiStore } from '@/stores/ui.store'

export function FollowUpsTab() {
  const followUps = useBlastStore((s) => s.followUps)
  const buyer = useBlastStore((s) => s.buyers[0])
  const { saveFollowUp, deleteFollowUp } = useBlastStore.getState()
  const toast = useUiStore((s) => s.showToast)
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const context = { deal: seedDeals[0], buyer, repFirstName: 'Dana' }
  const done = () => setEditing(null)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-lg font-semibold">Follow-ups</h2><p className="text-xs text-muted">A follow-up chases buyers who got the blast and said nothing. A reply stops theirs.</p></div>
        {editing !== 'new' && <button type="button" onClick={() => setEditing('new')} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">New follow-up</button>}
      </div>
      {editing === 'new' && <FollowUpForm context={context} onCancel={done} onSave={(f) => { saveFollowUp(f); toast('Follow-up saved'); done() }} />}
      {followUps.length === 0 && editing !== 'new' && <BuyerEmptyState icon={Repeat} title="No follow-ups yet." description="Build one here, or straight from Send a Blast with Build a new follow-up." />}
      <div className="grid gap-3 lg:grid-cols-2">{followUps.map((f) => (editing === f.id
        ? <FollowUpForm key={f.id} initial={f} context={context} onCancel={done} onSave={(v) => { saveFollowUp({ ...v, id: f.id }); toast('Follow-up saved'); done() }} />
        : <FollowUpCard key={f.id} followUp={f} onEdit={() => setEditing(f.id)} onDelete={() => deleteFollowUp(f.id)} />))}</div>
    </div>
  )
}
