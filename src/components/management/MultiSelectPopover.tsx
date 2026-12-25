import { useState } from 'react'
import { PlusCircle, Search } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

export interface MultiOption {
  id: string
  label: string
  sub?: string
}
export interface MultiGroup {
  title?: string
  options: MultiOption[]
}

interface MultiSelectPopoverProps {
  label: string
  groups: MultiGroup[]
  value: string[]
  onChange: (value: string[]) => void
  anyText: string
  /** Accent-tinted text even when nothing is selected (Leaderboard chip). */
  accent?: boolean
  /** Shown in place of the options (loading, empty or failed option lists). */
  status?: React.ReactNode
}

/** Pill button ("+ Channel") that opens a searchable checkbox list. */
export function MultiSelectPopover({ label, groups, value, onChange, anyText, accent, status }: MultiSelectPopoverProps) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id])
  const active = value.length > 0
  return (
    <Popover>
      <PopoverTrigger
        className={cn(
          'inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs transition-colors focus-visible:outline-1 focus-visible:outline-brand',
          active ? 'border-brand/50 bg-brand/10 text-brand' : 'border-dashed border-line bg-surface hover:bg-ink/10',
          accent && !active && 'text-brand',
        )}
      >
        <PlusCircle className="size-3.5" aria-hidden />
        {label}
        {active && <span className="rounded-full bg-brand/20 px-1.5 text-[10px] font-semibold">{value.length}</span>}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[260px] gap-0 border border-line bg-surface p-0">
        <div className="flex items-center gap-2 border-b border-line px-3">
          <Search className="size-3.5 text-muted" aria-hidden />
          <input aria-label={`Search ${label}`} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${label.toLowerCase()}…`} className="h-9 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-2" />
        </div>
        <div className="max-h-[280px] overflow-y-auto py-1">
          {status}
          {!status && groups.map((g) => {
            const opts = g.options.filter((o) => !q || `${o.label} ${o.sub ?? ''}`.toLowerCase().includes(q))
            if (!opts.length) return null
            return (
              <div key={g.title ?? 'g'} role="group" aria-label={g.title}>
                {g.title && <div className="text-eyebrow px-3 pt-2 pb-1">{g.title}</div>}
                {opts.map((o) => (
                  <label key={o.id} className="flex cursor-pointer items-start gap-2.5 px-3 py-1.5 hover:bg-ink/5">
                    <input type="checkbox" checked={value.includes(o.id)} onChange={() => toggle(o.id)} className="mt-0.5 size-3.5 accent-[var(--brand-strong)]" />
                    <span className="min-w-0">
                      <span className="block truncate text-xs">{o.label}</span>
                      {o.sub && <span className="block truncate text-[10px] text-muted-2">{o.sub}</span>}
                    </span>
                  </label>
                ))}
              </div>
            )
          })}
        </div>
        <div className="flex items-center justify-between border-t border-line px-3 py-2 text-[11px]">
          <span className="text-muted-2">{active ? `${value.length} selected` : anyText}</span>
          <button type="button" onClick={() => onChange([])} disabled={!active} className="text-brand disabled:text-muted-2">Clear</button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
