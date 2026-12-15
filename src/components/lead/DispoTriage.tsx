import { useState } from 'react'
import { format } from 'date-fns'
import { ChevronDown, Trash2 } from 'lucide-react'
import { Card } from '@/components/ui-shared/Card'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { buyerById, buyers } from '@/mocks/crm/buyers'
import { formatMoney } from '@/lib/format'
import { useCrmStore } from '@/stores/crm.store'
import { cn } from '@/lib/utils'
import type { Lead, TriageGroup } from '@/types/crm'

const labels: Record<TriageGroup, string> = { buyers: 'Buyers', agents: 'Agents', showings: 'Showings', offers: 'Offers', notInterested: 'Not interested' }
const moveTargets: TriageGroup[] = ['buyers', 'showings', 'offers', 'notInterested']

function Group({ lead, group, addable, collapsedByDefault }: { lead: Lead; group: TriageGroup; addable: boolean; collapsedByDefault?: boolean }) {
  const { addTriage, moveTriage, removeTriage } = useCrmStore.getState()
  const [open, setOpen] = useState(!collapsedByDefault)
  const [q, setQ] = useState('')
  const [amount, setAmount] = useState('')
  const items = lead.triage[group]
  const pool = buyers.filter((b) => (group === 'agents' ? b.kind === 'agent' : b.kind === 'buyer') && b.name.toLowerCase().includes(q.toLowerCase()))
  return (
    <Card className="p-0">
      <div className="flex items-center gap-2 px-4 py-3">
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex flex-1 items-center gap-2 text-left text-xs font-semibold"><ChevronDown className={cn('size-3.5 transition-transform', !open && '-rotate-90')} aria-hidden />{labels[group]}<span className="rounded-full bg-ink/10 px-2 py-0.5 text-[10px] font-normal text-muted">{items.length}</span></button>
        {addable && (
          <Popover><PopoverTrigger className="text-xs text-brand hover:underline" aria-label={`Add to ${labels[group]}`}>+ Add</PopoverTrigger>
            <PopoverContent align="end" className="w-64 gap-1 border border-line bg-surface p-2">
              <input aria-label="Search people" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="h-8 rounded-md border border-line bg-paper px-2 text-xs" />
              {group === 'offers' && <input aria-label="Offer amount" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} placeholder="Offer amount" className="h-8 rounded-md border border-line bg-paper px-2 text-xs" />}
              <div className="max-h-48 overflow-y-auto">{pool.map((b) => <button key={b.id} type="button" onClick={() => addTriage(lead.id, group, b.id, amount ? Number(amount) : null)} className="block w-full rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5">{b.name}<span className="block text-[10px] text-muted">{b.company}</span></button>)}</div>
              <button type="button" onClick={() => { const b = buyers.find((x) => !items.some((i) => i.personId === x.id)); if (b) addTriage(lead.id, group, b.id) }} className="rounded-md px-2 py-1.5 text-left text-xs text-brand hover:bg-ink/5">Add new…</button>
            </PopoverContent></Popover>
        )}
      </div>
      {open && items.length > 0 && (
        <ul className="divide-y divide-line border-t border-line">
          {items.map((e) => {
            const p = buyerById(e.personId)
            return (
              <li key={e.id} className="flex flex-wrap items-center gap-2 px-4 py-2 text-xs">
                <span className="flex-1"><b>{p?.name}</b> <span className="text-muted">{p?.company}</span></span>
                <span className="rounded bg-brand/15 px-1.5 py-0.5 text-[10px] text-brand">{labels[group]}</span>
                {e.amount ? <span className="tabular-nums">{formatMoney(e.amount)}</span> : null}<span className="text-muted">{format(e.date, 'MMM d')}</span>
                {group !== 'agents' && (
                  <Popover><PopoverTrigger className="rounded-md border border-line px-2 py-1 text-[11px]" aria-label={`Move ${p?.name}`}>Move to</PopoverTrigger>
                    <PopoverContent align="end" className="w-40 gap-0 border border-line bg-surface p-1">{moveTargets.filter((t) => t !== group).map((t) => <button key={t} type="button" onClick={() => moveTriage(lead.id, group, e.id, t)} className="rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5">{labels[t]}</button>)}</PopoverContent></Popover>
                )}
                <button type="button" aria-label={`Remove ${p?.name}`} onClick={() => removeTriage(lead.id, group, e.id)} className="text-muted-2 hover:text-danger"><Trash2 className="size-3.5" /></button>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

export function DispoTriage({ lead }: { lead: Lead }) {
  const total = Object.values(lead.triage).reduce((s, a) => s + a.length, 0)
  return (
    <div className="space-y-4">
      <p className="text-xs text-muted">Operations' working list, buyers, agents, showings and offers on this deal, each in the furthest stage they've reached, and anyone who passed under Not interested. Everyone from here is saved to the Database, not attached to the deal.</p>
      {total === 0 && <div className="rounded-xl border border-dashed border-line p-4 text-xs text-muted">Nobody pinned yet. Working buyers, interviewing listing agents, or comparing title companies? Add them to a stage below so dispo has the shortlist.</div>}
      <p className="text-eyebrow">People</p>
      <Group lead={lead} group="buyers" addable /><Group lead={lead} group="agents" addable />
      <p className="text-eyebrow">Progress</p>
      <Group lead={lead} group="notInterested" addable={false} collapsedByDefault /><Group lead={lead} group="showings" addable /><Group lead={lead} group="offers" addable />
    </div>
  )
}
