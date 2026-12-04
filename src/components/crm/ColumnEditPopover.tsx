import { useState } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { stageSwatches } from '@/mocks/crm/pipelines'
import { cn } from '@/lib/utils'

export function ColumnEditPopover({ name, color, onSave }: { name: string; color: string; onSave: (p: { name: string; color: string }) => void }) {
  const [open, setOpen] = useState(false)
  const [n, setN] = useState(name)
  const [c, setC] = useState(color)
  const save = () => { onSave({ name: n.trim() || name, color: c }); setOpen(false) }
  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (o) { setN(name); setC(color) } }}>
      <PopoverTrigger aria-label={`Edit column ${name}`} className="rounded p-1 text-muted hover:bg-ink/10 hover:text-ink"><MoreHorizontal className="size-4" aria-hidden /></PopoverTrigger>
      <PopoverContent align="end" className="w-60 border border-line bg-surface p-3">
        <label className="text-eyebrow" htmlFor="col-rename">Rename</label>
        <input id="col-rename" value={n} onChange={(e) => setN(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setOpen(false) }} className="h-9 w-full rounded-lg border border-line bg-paper px-2 text-xs" />
        <p className="text-eyebrow">Color</p>
        <div className="grid grid-cols-8 gap-1.5" role="radiogroup" aria-label="Column color">
          {stageSwatches.map((s) => <button key={s} type="button" role="radio" aria-checked={c === s} aria-label={s} onClick={() => setC(s)} className={cn('size-5 rounded-full ring-offset-2 ring-offset-surface', c === s && 'ring-2 ring-ink')} style={{ background: s }} />)}
        </div>
        <button type="button" onClick={save} className="h-8 rounded-lg bg-brand-strong text-xs font-medium text-white">Save</button>
      </PopoverContent>
    </Popover>
  )
}
