import { tabScrollRef } from '@/lib/tabScroll'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface TabDef<T extends string> { id: T; label: string; icon?: LucideIcon; badge?: number | string }

/** Scrollable tablist; active tab is a filled pill. */
export function TabStrip<T extends string>({ tabs, value, onChange, label, bare }: { tabs: TabDef<T>[]; value: T; onChange: (t: T) => void; label: string; bare?: boolean }) {
  return (
    <div ref={tabScrollRef} role="tablist" aria-label={label} className={cn('flex gap-1 overflow-x-auto', !bare && 'border-b border-line px-4 py-2 sm:px-6')}>
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)} className={cn('inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium', value === t.id ? 'bg-brand-strong text-white' : 'text-muted hover:text-ink')}>
          {t.icon && <t.icon className="size-3.5" aria-hidden />}{t.label}{t.badge !== undefined && <span className="rounded-full bg-white/15 px-1.5 text-[10px]">{t.badge}</span>}
        </button>
      ))}
    </div>
  )
}
