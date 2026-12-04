import { Mail, MessageSquare } from 'lucide-react'
import { formatDistanceStrict } from 'date-fns'
import { formatCompact } from '@/lib/format'
import { DEMO_NOW } from '@/mocks/now'
import { cn } from '@/lib/utils'
import type { Buyer } from '@/types/comms'

interface Props { buyers: Buyer[]; selected: Set<string>; onToggle: (id: string) => void }

/** Card-style rows (they read as a table on wide screens and stack on phones). */
export function BuyerSelectionTable({ buyers, selected, onToggle }: Props) {
  if (buyers.length === 0) return <p className="p-6 text-center text-xs text-muted">No buyers match these filters.</p>
  return (
    <ul className="max-h-[420px] divide-y divide-line overflow-y-auto rounded-lg border border-line" aria-label="Buyers">
      {buyers.map((b) => (
        <li key={b.id}>
          <label className={cn('flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-xs hover:bg-ink/5', selected.has(b.id) && 'bg-brand/10', !b.optedIn && 'opacity-60')}>
            <input type="checkbox" checked={selected.has(b.id)} onChange={() => onToggle(b.id)} aria-label={`Select ${b.name}`} className="accent-[var(--brand-strong)]" />
            <span className="min-w-[110px] flex-1"><span className="block font-semibold">{b.name}</span><span className="block text-[10px] text-muted">{b.company}</span></span>
            <span className="min-w-[110px] text-[11px] text-muted">{b.markets.join(', ')}<br />{b.counties[0]}</span>
            <span className="tabular-nums text-[11px]">${formatCompact(b.minPrice)}–${formatCompact(b.maxPrice)}</span>
            <span className="text-[10px] text-muted">{b.lastBlastedAt ? `blasted ${formatDistanceStrict(b.lastBlastedAt, DEMO_NOW, { addSuffix: true })}` : 'never blasted'}{b.lastResponse && ` · “${b.lastResponse}”`}</span>
            <span className="ml-auto flex gap-1 text-muted"><MessageSquare className="size-3.5" aria-label="Text" /><Mail className="size-3.5" aria-label="Email" /></span>
            {!b.optedIn && <span className="rounded bg-danger/15 px-1.5 text-[9px] text-danger">Opted out</span>}
          </label>
        </li>
      ))}
    </ul>
  )
}
