import { cn } from '@/lib/utils'

export interface SubNavItem { id: string; title: string; subtitle?: string; right?: string }

/** Left section list; collapses to a select below md. */
export function SubNav({ items, value, onChange, label }: { items: SubNavItem[]; value: string; onChange: (id: string) => void; label: string }) {
  return (
    <>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="m-4 h-9 w-[calc(100%-2rem)] rounded-lg border border-line bg-surface px-3 text-xs md:hidden">{items.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}</select>
      <nav aria-label={label} className="hidden w-[220px] shrink-0 space-y-0.5 border-r border-line p-3 md:block xl:w-[260px]">
        {items.map((i) => (
          <button key={i.id} type="button" aria-current={value === i.id ? 'page' : undefined} onClick={() => onChange(i.id)} className={cn('block w-full rounded-lg px-3 py-2 text-left', value === i.id ? 'bg-brand/15' : 'hover:bg-ink/5')}>
            <span className="flex items-center justify-between gap-2 text-xs font-semibold">{i.title}{i.right && <span className="text-[10px] font-normal text-muted">{i.right}</span>}</span>
            {i.subtitle && <span className="block text-[10.5px] text-muted">{i.subtitle}</span>}
          </button>
        ))}
      </nav>
    </>
  )
}
