import { Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Drip } from '@/types/admin'

export function DripList({ drips, activeId, onPick, onNew }: { drips: Drip[]; activeId: string | null; onPick: (id: string) => void; onNew: () => void }) {
  return (
    <aside aria-label="Drip campaigns" className="w-full shrink-0 space-y-2 lg:w-[240px]">
      <button type="button" onClick={onNew} className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-brand-strong text-xs font-medium text-white"><Plus className="size-3.5" aria-hidden />New Drip Campaign</button>
      <ul className="space-y-1">{drips.map((d) => (
        <li key={d.id}><button type="button" aria-current={activeId === d.id} onClick={() => onPick(d.id)} className={cn('flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs', activeId === d.id ? 'bg-brand/15' : 'hover:bg-ink/5')}>
          <span aria-label={d.active ? 'Active' : 'Inactive'} className={cn('size-2 shrink-0 rounded-full', d.active ? 'bg-success' : 'bg-muted-2')} /><span className="min-w-0 flex-1 truncate font-medium">{d.name}</span><span className="text-[10px] text-muted">{d.leadCount}</span></button></li>
      ))}</ul>
    </aside>
  )
}
