import { displayName, location } from '@/components/directory/directoryHelpers'
import { RankBadge } from '@/components/directory/RankBadge'
import { Sheet } from '@/components/ui/sheet'
import { formatMoney } from '@/lib/format'
import { useDirectoryStore } from '@/stores/directory.store'
import { useUiStore } from '@/stores/ui.store'
import type { DirectoryContact } from '@/types/records'

export function DirectoryContactPanel({ contact, onClose }: { contact: DirectoryContact | null; onClose: () => void }) {
  const toast = useUiStore((s) => s.showToast)
  const update = useDirectoryStore((s) => s.update)
  if (!contact) return null
  const kv = (k: string, v: string) => <div className="flex justify-between border-b border-line py-1.5 text-xs"><dt className="text-muted">{k}</dt><dd>{v || '—'}</dd></div>
  const isBuyer = contact.category === 'buyers'
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()} title={displayName(contact)} description={`${contact.company} · ${location(contact) || 'No location'}`}>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <p className="flex items-center gap-2 text-xs"><RankBadge rank={contact.rank} />{contact.deals} deals · {contact.closed} closed</p>
        <dl className="mt-3">{kv('Phone', `${contact.phone} (${contact.phoneType})`)}{kv('Email', contact.email)}{kv('Website', contact.website)}{kv('Address', contact.address)}{kv('County', contact.county)}</dl>
        <div className="mt-3 flex flex-wrap gap-1">{contact.tags.map((t) => <span key={t} className="rounded bg-ink/10 px-1.5 py-0.5 text-[10px] text-muted">{t}</span>)}</div>
        <textarea aria-label="Notes" rows={3} value={contact.notes} onChange={(e) => update(contact.id, { notes: e.target.value })} className="mt-3 w-full resize-none rounded-lg border border-line bg-paper p-2 text-xs" placeholder="Notes" />
        {isBuyer && (
          <>
            {/* [INFERRED] buy box + deal history */}
            <h3 className="text-eyebrow mt-4 mb-1">Buy box</h3>
            <dl>{kv('Markets', contact.buyBox.markets.join(', '))}{kv('Price range', `${formatMoney(contact.buyBox.minPrice)} – ${formatMoney(contact.buyBox.maxPrice)}`)}{kv('Types', contact.buyBox.types.join(', '))}</dl>
            <h3 className="text-eyebrow mt-4 mb-1">Deal history</h3>
            <ul className="space-y-1 text-xs text-muted">{Array.from({ length: Math.min(3, contact.deals) }, (_, i) => <li key={i}>{100 + i * 31} Example Street · {i === 0 ? 'Closed' : 'Offer sent'} (fake)</li>)}{contact.deals === 0 && <li>No deals yet.</li>}</ul>
            <button type="button" onClick={() => toast('Buyers in the Operations Database are already available in Buyer Blast.')} className="mt-4 h-9 w-full rounded-lg bg-brand-strong text-xs font-medium text-white">Add to Buyer Blast</button>
          </>
        )}
      </div>
    </Sheet>
  )
}
