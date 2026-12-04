import { Search } from 'lucide-react'
import { MultiSelectPopover } from '@/components/management/MultiSelectPopover'

export interface BuyerFilters { search: string; types: string[]; markets: string[]; tags: string[]; maxPrice: number | null; stale: 'any' | '14d' | 'never'; optedInOnly: boolean }
export const emptyBuyerFilters: BuyerFilters = { search: '', types: [], markets: [], tags: [], maxPrice: null, stale: 'any', optedInOnly: false }

const o = (a: string[]) => [{ options: a.map((x) => ({ id: x, label: x })) }]

export function BuyerFilterBar({ value, onChange, markets, tags }: { value: BuyerFilters; onChange: (p: Partial<BuyerFilters>) => void; markets: string[]; tags: string[] }) {
  return (
    <div className="space-y-2">
      <label className="relative block"><Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" aria-hidden /><input aria-label="Search buyers" value={value.search} onChange={(e) => onChange({ search: e.target.value })} placeholder="Search buyers…" className="h-9 w-full rounded-lg border border-line bg-paper pr-3 pl-9 text-xs" /></label>
      <div className="flex flex-wrap items-center gap-2">
        <MultiSelectPopover label="Type" anyText="Any type" value={value.types} onChange={(types) => onChange({ types })} groups={o(['flipper', 'landlord', 'builder'])} />
        <MultiSelectPopover label="Markets" anyText="Any market" value={value.markets} onChange={(m) => onChange({ markets: m })} groups={o(markets)} />
        <MultiSelectPopover label="Tags" anyText="Any tag" value={value.tags} onChange={(t) => onChange({ tags: t })} groups={o(tags)} />
        <select aria-label="Max price" value={value.maxPrice ?? ''} onChange={(e) => onChange({ maxPrice: e.target.value ? Number(e.target.value) : null })} className="h-9 rounded-full border border-line bg-surface px-3 text-xs"><option value="">Any price</option>{[150000, 200000, 250000, 300000].map((p) => <option key={p} value={p}>Buys up to ${p / 1000}k+</option>)}</select>
        <select aria-label="Last contacted" value={value.stale} onChange={(e) => onChange({ stale: e.target.value as BuyerFilters['stale'] })} className="h-9 rounded-full border border-line bg-surface px-3 text-xs"><option value="any">Last blasted: any</option><option value="14d">Not in 14 days</option><option value="never">Never blasted</option></select>
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={value.optedInOnly} onChange={(e) => onChange({ optedInOnly: e.target.checked })} className="accent-[var(--brand-strong)]" />Opted in</label>
      </div>
    </div>
  )
}
