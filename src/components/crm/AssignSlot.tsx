import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Avatar } from '@/components/crm/Avatar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { people, personById } from '@/mocks/management/people'
import type { OwnerRole } from '@/types/crm'

export function AssignSlot({ role, label, personId, onAssign }: { role: OwnerRole; label: string; personId: string | null; onAssign: (role: OwnerRole, id: string | null) => void }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const p = personById(personId)
  const list = people.filter((x) => x.name.toLowerCase().includes(q.toLowerCase()))
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger aria-label={`${label}: ${p?.name ?? 'unassigned'}`} className="flex shrink-0 flex-col items-start gap-0.5 rounded-lg px-2 py-1 text-left hover:bg-ink/5 focus-visible:outline-1 focus-visible:outline-brand">
        <span className="text-[9px] font-bold tracking-widest text-muted uppercase">{label}</span>
        <span className="flex items-center gap-1.5 text-xs">{p ? <><Avatar id={p.id} size={20} />{p.name}</> : <span className="text-brand">+ Assign</span>}<ChevronDown className="size-3 text-muted" aria-hidden /></span>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-56 gap-1 border border-line bg-surface p-2">
        <input aria-label="Search people" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people" className="h-8 rounded-md border border-line bg-paper px-2 text-xs" />
        <div className="max-h-56 overflow-y-auto">
          {personId && <button type="button" onClick={() => { onAssign(role, null); setOpen(false) }} className="w-full rounded-md px-2 py-1.5 text-left text-xs text-muted hover:bg-ink/5">Unassign</button>}
          {list.map((x) => <button key={x.id} type="button" onClick={() => { onAssign(role, x.id); setOpen(false) }} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5"><Avatar id={x.id} size={20} />{x.name}</button>)}
        </div>
      </PopoverContent>
    </Popover>
  )
}
