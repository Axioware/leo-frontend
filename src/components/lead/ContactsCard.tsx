import { useState } from 'react'
import { Mail, MessageSquare, Phone, Users } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Avatar } from '@/components/crm/Avatar'
import { CollapsibleCard, linkBtn } from '@/components/lead/CollapsibleCard'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useCrmStore } from '@/stores/crm.store'
import { useUiStore } from '@/stores/ui.store'
import type { Lead } from '@/types/crm'

const inp = 'h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs'

export function ContactsCard({ lead }: { lead: Lead }) {
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ name: '', phone: '', email: '', role: 'Seller' })
  const addContact = useCrmStore((s) => s.addContact)
  const toast = useUiStore((s) => s.showToast)
  const navigate = useNavigate()
  const act = (label: string) => toast(`${label} is simulated in the demo`)
  return (
    <CollapsibleCard title="Contacts" icon={Users} right={<button type="button" onClick={() => setOpen(true)} className={linkBtn}>+ Add contact</button>}>
      {lead.contacts.length === 0 && <p className="text-xs text-muted">No contacts on this lead yet.</p>}
      <ul className="divide-y divide-line">
        {lead.contacts.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-3 py-2.5">
            <Avatar name={c.name} size={30} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-sm">
                <button type="button" onClick={() => navigate(`?tab=conversation&contact=${c.id}`)} className="text-brand hover:underline">{c.name}</button>
                <MessageSquare className="size-3.5 text-muted" aria-label="Open conversation" />
                {c.primary && <span className="rounded bg-brand/15 px-1.5 py-0.5 text-[9px] font-bold text-brand">PRIMARY</span>}
              </p>
              <p className="font-mono text-[11px] text-muted">{c.phone || '—'} <span className="font-sans">· {c.email || 'no email'}</span></p>
            </div>
            {([['Call', Phone], ['Text', MessageSquare], ['Email', Mail]] as const).map(([l, Icon]) => (
              <button key={l} type="button" aria-label={`${l} ${c.name}`} onClick={() => act(l)} className="flex size-7 items-center justify-center rounded-md border border-line text-muted hover:text-ink"><Icon className="size-3.5" aria-hidden /></button>
            ))}
          </li>
        ))}
      </ul>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogTitle>Add contact</DialogTitle><DialogDescription>Adds a person to this lead.</DialogDescription>
          <input aria-label="Name" placeholder="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={inp} />
          <input aria-label="Phone" placeholder="(555) 010-0101" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className={inp} />
          <input aria-label="Email" placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={inp} />
          <input aria-label="Role" placeholder="Role" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} className={inp} />
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setOpen(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button>
            <button type="button" disabled={!f.name.trim()} onClick={() => { addContact(lead.id, f); setF({ name: '', phone: '', email: '', role: 'Seller' }); setOpen(false) }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Add contact</button></div>
        </DialogContent>
      </Dialog>
    </CollapsibleCard>
  )
}
