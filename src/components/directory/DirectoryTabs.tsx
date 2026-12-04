import { tabScrollRef } from '@/lib/tabScroll'
import { categoryLabels, categoryOrder } from '@/mocks/records'
import { cn } from '@/lib/utils'
import type { DirectoryCategory, DirectoryContact } from '@/types/records'

export function DirectoryTabs({ value, onChange, contacts }: { value: DirectoryCategory; onChange: (c: DirectoryCategory) => void; contacts: DirectoryContact[] }) {
  return (
    <div ref={tabScrollRef} role="tablist" aria-label="Directory categories" className="flex flex-wrap gap-1">
      {categoryOrder.map((c) => (
        <button key={c} type="button" role="tab" aria-selected={value === c} onClick={() => onChange(c)} className={cn('inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium', value === c ? 'bg-brand-strong text-white' : 'text-muted hover:text-ink')}>
          {categoryLabels[c]}<span className="rounded-full bg-white/15 px-1.5 text-[10px]">{contacts.filter((x) => x.category === c).length}</span>
        </button>
      ))}
    </div>
  )
}
