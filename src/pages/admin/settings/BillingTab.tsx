import { format } from 'date-fns'
import { InfoCallout } from '@/components/admin/InfoCallout'
import { SegmentedField } from '@/components/admin/SegmentedField'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { SimulatedActionButton } from '@/components/admin/SimulatedActionButton'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { plans } from '@/mocks/admin'
import { useTeamStore } from '@/stores/team.store'
import { useState } from 'react'
import type { Plan } from '@/types/admin'

const price = (p: Plan, yearly: boolean) => (yearly ? Math.round(p.monthly * 0.8) : p.monthly)

function PlanView() {
  const { planId, yearly, cancelled, members, invites } = useTeamStore()
  const set = useTeamStore((s) => s.set)
  const [cancel, setCancel] = useState(false)
  const used = members.length + invites.length
  return (
    <div className="space-y-4">
      <InfoCallout variant="warning">Billing is simulated. No payment provider is connected, and no card is ever collected.</InfoCallout>
      <SegmentedField label="Billing period" value={yearly ? 'yearly' : 'monthly'} onChange={(v) => set({ yearly: v === 'yearly' })} options={[{ value: 'monthly', label: 'Monthly' }, { value: 'yearly', label: 'Yearly (save 20%)' }]} />
      <div className="grid gap-3 sm:grid-cols-3">{plans.map((p) => (
        <div key={p.id} className={`rounded-xl border p-4 ${planId === p.id ? 'border-brand bg-brand-soft/30' : 'border-line bg-surface'}`}><p className="font-medium">{p.name}</p><p className="text-3xl font-semibold tabular-nums">${price(p, yearly)}<span className="text-xs text-muted">/mo</span></p><p className="mb-3 text-xs text-muted">{p.blurb}</p>
          {planId === p.id ? <span className="text-xs text-success">Current plan</span> : <button type="button" disabled={used > p.seats} title={used > p.seats ? `You have ${used} seats in use` : undefined} onClick={() => set({ planId: p.id, cancelled: false })} className="h-8 rounded-lg border border-line px-3 text-xs disabled:opacity-40">Switch to {p.name}</button>}</div>
      ))}</div>
      <SettingsCard title="Payment method"><p className="text-xs text-muted">Not available in demo.</p></SettingsCard>
      <SettingsCard title="Cancel plan">{cancelled ? <p className="text-xs text-amber-300">Cancellation noted locally. Nothing was cancelled.</p> : <button type="button" onClick={() => setCancel(true)} className="text-xs text-danger hover:underline">Cancel plan</button>}</SettingsCard>
      <ConfirmDialog open={cancel} onOpenChange={setCancel} title="Cancel plan?" description="Simulated. This only marks the demo workspace locally." confirmLabel="Cancel plan" onConfirm={() => { set({ cancelled: true }); setCancel(false) }} />
    </div>
  )
}

function Credit() {
  const c = useTeamStore((s) => s.credit)
  const set = useTeamStore((s) => s.set)
  return <SettingsCard title="Usage credit" description="Pays for calls and texts."><p className="text-3xl font-semibold tabular-nums">${c.balance.toFixed(2)}</p><div className="flex flex-wrap gap-2"><SimulatedActionButton primary message="added $50 of demo credit. Nothing was charged." onDone={() => set({ credit: { ...c, balance: c.balance + 50 } })}>Add $50 credit</SimulatedActionButton></div>
    <label className="block space-y-1 text-xs"><span className="text-eyebrow">Reload when balance falls below ($)</span><input type="number" aria-label="Reload threshold" value={c.threshold} onChange={(e) => set({ credit: { ...c, threshold: Number(e.target.value) } })} className="h-9 w-32 rounded-lg border border-line bg-paper px-2.5" /></label></SettingsCard>
}

function History() {
  const pay = useTeamStore((s) => s.payments)
  return <SettingsCard title="History"><table className="w-full text-xs"><tbody>{pay.map((p) => <tr key={p.id} className="border-t border-line first:border-0"><td className="p-2">{format(p.at, 'MMM d, yyyy')}</td><td className="p-2">{p.kind}</td><td className="p-2">{p.desc}</td><td className="p-2 text-right tabular-nums">${Math.abs(p.amount).toFixed(2)}</td></tr>)}</tbody></table></SettingsCard>
}

export default function BillingTab({ sub }: { sub: string }) {
  return sub === 'credit' ? <Credit /> : sub === 'history' ? <History /> : <PlanView />
}
