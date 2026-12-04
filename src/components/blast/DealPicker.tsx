import { BedDouble, Bath, Ruler } from 'lucide-react'
import { format } from 'date-fns'
import { seedDeals } from '@/mocks/comms/deal'
import { formatMoney } from '@/lib/format'
import type { BlastDeal } from '@/types/comms'

export function DealPicker({ dealId, onChange }: { dealId: string | null; onChange: (id: string | null) => void }) {
  const deal: BlastDeal | undefined = seedDeals.find((d) => d.id === dealId)
  return (
    <div className="space-y-3">
      <select aria-label="Deal" value={dealId ?? ''} onChange={(e) => onChange(e.target.value || null)} className="h-9 w-full rounded-lg border border-line bg-paper px-2.5 text-xs">
        <option value="">Pick a deal from Dispositions</option>
        {seedDeals.map((d) => <option key={d.id} value={d.id}>{d.address}, {d.city} · {d.type} · {formatMoney(d.price)}</option>)}
      </select>
      {deal && (
        <div className="rounded-xl border border-line bg-paper/50 p-3 text-xs">
          <p className="font-semibold">{deal.address}, {deal.city}, {deal.state} {deal.zip}</p>
          <p className="mt-1 text-muted">{deal.type} · Price {formatMoney(deal.price)} · ARV {formatMoney(deal.arv)} · Rehab {formatMoney(deal.rehab)}</p>
          <p className="mt-1 flex flex-wrap items-center gap-3 text-muted"><span className="inline-flex items-center gap-1"><BedDouble className="size-3" aria-hidden />{deal.beds} bd</span><span className="inline-flex items-center gap-1"><Bath className="size-3" aria-hidden />{deal.baths} ba</span><span className="inline-flex items-center gap-1"><Ruler className="size-3" aria-hidden />{deal.sqft.toLocaleString()} sqft</span><span>Lot {deal.lot}</span></p>
          <p className="mt-1 text-muted">Offers due {format(deal.offersDue, 'MMM d')} · <span className="text-brand">{deal.page}</span></p>
        </div>
      )}
    </div>
  )
}
