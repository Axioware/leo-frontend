import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { cardFieldGroups, columnCategories, columnDefs, MAX_COLUMNS } from '@/components/crm/fields'
import { defaultCardFields } from '@/stores/boardPrefs.store'

const trigger = 'inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10 focus-visible:outline-1 focus-visible:outline-brand'

export function CardFieldsPopover({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [q, setQ] = useState('')
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id])
  return (
    <Popover>
      <PopoverTrigger className={trigger} aria-label="Fields to show">Fields to Show <span className="rounded-full bg-brand/20 px-1.5 text-[10px] font-semibold text-brand">{value.length}</span></PopoverTrigger>
      <PopoverContent align="end" className="max-h-[70vh] w-[min(600px,94vw)] gap-3 overflow-y-auto border border-line bg-surface p-4">
        <div className="flex items-center justify-between"><p className="text-eyebrow">Show on every card, yours, this board only</p><button type="button" onClick={() => onChange(defaultCardFields)} className="text-xs text-brand hover:underline">Reset</button></div>
        <label className="relative block"><Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" aria-hidden /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search fields" aria-label="Search fields" className="h-9 w-full rounded-lg border border-line bg-paper pr-3 pl-9 text-xs outline-none" /></label>
        <p className="text-[11px] text-muted">The property address always shows, it is what a deal is named by.</p>
        {cardFieldGroups.map((g) => {
          const fields = g.fields.filter((f) => !q || `${f.label} ${f.desc}`.toLowerCase().includes(q.toLowerCase()))
          if (!fields.length) return null
          return (
            <div key={g.group}>
              <h4 className="text-eyebrow mb-1.5">{g.group}</h4>
              <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
                {fields.map((f) => (
                  <label key={f.id} className="flex cursor-pointer items-start gap-2 rounded p-1 hover:bg-ink/5">
                    <input type="checkbox" checked={value.includes(f.id)} onChange={() => toggle(f.id)} className="mt-0.5 size-3.5 accent-[var(--brand-strong)]" />
                    <span><span className="block text-xs font-semibold">{f.label}</span><span className="block text-[10px] text-muted-2">{f.desc}</span></span>
                  </label>
                ))}
              </div>
            </div>
          )
        })}
      </PopoverContent>
    </Popover>
  )
}

export function ColumnsPopover({ value, onChange, defaults }: { value: string[]; onChange: (v: string[]) => void; defaults: string[] }) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const atCap = value.length >= MAX_COLUMNS
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id])
  const matches = useMemo(() => columnDefs.filter((c) => (!q || `${c.label} ${c.desc}`.toLowerCase().includes(q.toLowerCase())) && (cat === 'All' || c.category === cat)), [q, cat])
  return (
    <Popover>
      <PopoverTrigger className={trigger} aria-label="Choose columns">Columns <span className="rounded-full bg-brand/20 px-1.5 text-[10px] font-semibold text-brand">{value.length}</span></PopoverTrigger>
      <PopoverContent align="end" className="max-h-[70vh] w-[min(560px,94vw)] gap-3 overflow-y-auto border border-line bg-surface p-4">
        <div className="flex items-center justify-between"><p className="text-eyebrow">Show in this table · up to {MAX_COLUMNS}</p><button type="button" onClick={() => onChange(defaults)} className="text-xs text-brand hover:underline">Reset</button></div>
        <label className="relative block"><Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" aria-hidden /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search columns" aria-label="Search columns" className="h-9 w-full rounded-lg border border-line bg-paper pr-3 pl-9 text-xs outline-none" /></label>
        <div className="flex flex-wrap gap-1.5">
          {['All', ...columnCategories].map((c) => {
            const n = c === 'All' ? columnDefs.length : columnDefs.filter((d) => d.category === c).length
            return <button key={c} type="button" onClick={() => setCat(c)} className={cn('rounded-full px-2.5 py-1 text-[11px]', cat === c ? 'bg-brand/15 text-brand' : 'bg-ink/5 text-muted hover:text-ink')}>{c} {n}</button>
          })}
        </div>
        <p className="text-[11px] text-muted">Drag a column's heading in the table to move it.{atCap && ' You are at the limit; untick one to add another.'}</p>
        <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
          {matches.map((c) => {
            const on = value.includes(c.id)
            return (
              <label key={c.id} className={cn('flex items-start gap-2 rounded p-1 hover:bg-ink/5', !on && atCap ? 'cursor-not-allowed opacity-40' : 'cursor-pointer')}>
                <input type="checkbox" checked={on} disabled={!on && atCap} onChange={() => toggle(c.id)} className="mt-0.5 size-3.5 accent-[var(--brand-strong)]" />
                <span><span className="block text-xs font-semibold">{c.label}</span><span className="block text-[10px] text-muted-2">{c.desc}</span></span>
              </label>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}
