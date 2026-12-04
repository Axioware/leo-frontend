import { format } from 'date-fns'
import { Link } from 'react-router-dom'
import { Phone, MessageSquare } from 'lucide-react'
import { Avatar } from '@/components/crm/Avatar'
import { Badge } from '@/components/ui-shared/Badge'
import { Sheet } from '@/components/ui/sheet'
import { TagInput } from '@/components/forms/TagInput'
import type { ContactRow } from '@/lib/contacts'
import { formatMoney } from '@/lib/format'
import { personName } from '@/mocks/management/people'
import { useContactsStore } from '@/stores/contacts.store'
import { useCrmStore } from '@/stores/crm.store'
import { useUiStore } from '@/stores/ui.store'

/** [INFERRED] detail layout. */
export function ContactDetailPanel({ row, onClose }: { row: ContactRow | null; onClose: () => void }) {
  const patch = useContactsStore((s) => s.patch)
  const toast = useUiStore((s) => s.showToast)
  const lead = useCrmStore((s) => s.leads.find((l) => l.id === row?.leadId))
  if (!row) return null
  const sec = (t: string) => <h3 className="text-eyebrow mt-4 mb-1.5">{t}</h3>
  const kv = (k: string, v: string) => <div className="flex justify-between border-b border-line py-1.5 text-xs"><dt className="text-muted">{k}</dt><dd>{v || '—'}</dd></div>
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()} title={row.name} description={`${row.phone || 'No phone'} · ${row.email || 'No email'}`}>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex items-center gap-3"><Avatar name={row.name} size={40} /><div className="space-y-1"><Badge variant="accent">{row.status}</Badge><p className="text-[11px] text-muted">Assigned: {personName(row.assignee, 'Unassigned')}</p></div></div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => toast('Simulated: call is not placed in the demo.')} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-success px-3 text-xs font-semibold text-white"><Phone className="size-3.5" aria-hidden />Call</button>
          <button type="button" onClick={() => toast('Simulated: text is not sent in the demo.')} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-3 text-xs"><MessageSquare className="size-3.5" aria-hidden />Text</button>
          {row.leadId && <Link to={`/leads/${row.leadId}`} className="inline-flex h-8 items-center rounded-lg border border-brand/60 px-3 text-xs text-brand">Open lead →</Link>}
        </div>
        {sec('Contact info')}<dl>{kv('Phone', row.phone)}{kv('Email', row.email)}{kv('Source', row.source)}</dl>
        {sec('Property')}<dl>{kv('Address', row.address)}{kv('Created', format(row.created, 'MMM d, yyyy'))}</dl>
        {sec('Deal numbers')}<dl>{kv('Asking', formatMoney(row.asking))}{kv('Last offer', formatMoney(row.lastOffer))}{kv('Cash MAO', formatMoney(row.cashMao))}{kv('Contract price', formatMoney(row.ucPrice))}</dl>
        {sec('Tags')}<TagInput value={row.tags} onChange={(tags) => patch(row.id, { tags })} placeholder="Add tags" />
        {sec('Notes')}<textarea aria-label="Notes" rows={3} value={row.notes} onChange={(e) => patch(row.id, { notes: e.target.value })} className="w-full resize-none rounded-lg border border-line bg-paper p-2 text-xs" />
        {sec('Recent activity')}
        <ul className="space-y-1 text-[11px]">{(lead?.timeline ?? []).slice(-5).reverse().map((e) => <li key={e.id} className="text-muted">{format(e.at, 'MMM d')} · {e.kind === 'system' ? e.text : e.kind === 'message' ? e.text : e.kind === 'call' ? 'Call' : 'Note'}</li>)}{!lead && <li className="text-muted">No activity yet.</li>}</ul>
      </div>
    </Sheet>
  )
}
