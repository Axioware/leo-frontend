import { useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export function TaskGroup({ title, count, danger, defaultOpen = true, children }: { title: string; count: number; danger?: boolean; defaultOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen)
  if (count === 0) return null
  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={cn('flex w-full items-center gap-2 border-b border-line px-3 py-2 text-left text-xs font-semibold', danger && 'text-danger')}>
        <ChevronDown className={cn('size-3.5 transition-transform', !open && '-rotate-90')} aria-hidden />{title}<span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-normal', danger ? 'bg-danger/20' : 'bg-ink/10 text-muted')}>{count}</span>
      </button>
      {open && <ul>{children}</ul>}
    </section>
  )
}
