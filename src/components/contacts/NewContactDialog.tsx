import { useState } from 'react'
import { FormField, inputCls } from '@/components/forms/FormField'
import { RecordFormDialog } from '@/components/forms/RecordFormDialog'
import { TagInput } from '@/components/forms/TagInput'
import { newContactSchema, type NewContactValues } from '@/lib/contacts'
import { useContactsStore } from '@/stores/contacts.store'
import { useUiStore } from '@/stores/ui.store'

const empty: NewContactValues = { firstName: '', lastName: '', phone: '', email: '', address: '', city: '', state: '', zip: '', source: 'Manual', tags: [], notes: '' }

export function NewContactDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const addExtra = useContactsStore((s) => s.addExtra)
  const toast = useUiStore((s) => s.showToast)
  const [v, setV] = useState<NewContactValues>(empty)
  const parsed = newContactSchema.safeParse(v)
  const errors: Record<string, string> = {}
  if (!parsed.success) for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message
  const [touched, setTouched] = useState(false)
  const set = <K extends keyof NewContactValues>(k: K, val: NewContactValues[K]) => setV((x) => ({ ...x, [k]: val }))
  const field = (k: 'firstName' | 'lastName' | 'phone' | 'email' | 'address' | 'city' | 'state' | 'zip', label: string, ph?: string) => (
    <FormField label={label} error={touched ? errors[k] : undefined}><input aria-label={label} placeholder={ph} value={v[k]} onChange={(e) => set(k, e.target.value)} className={inputCls} /></FormField>
  )
  return (
    <RecordFormDialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) { setV(empty); setTouched(false) } }} title="New contact" description="Adds a contact with no deal yet." submitLabel="Add contact"
      onSubmit={() => { setTouched(true); if (!parsed.success) return; const d = parsed.data; addExtra({ name: `${d.firstName} ${d.lastName}`.trim() || d.phone, phone: d.phone, email: d.email, address: d.address, city: d.city, state: d.state, zip: d.zip, source: d.source, tags: d.tags, notes: d.notes }); toast('Contact added'); onOpenChange(false); setV(empty); setTouched(false) }}>
      <div className="grid gap-3 sm:grid-cols-2">{field('firstName', 'First name', 'Jane')}{field('lastName', 'Last name')}{field('phone', 'Phone', '(555) 123-4567')}{field('email', 'Email')}</div>
      {field('address', 'Address', '123 Main St')}<div className="grid gap-3 sm:grid-cols-3">{field('city', 'City')}{field('state', 'State')}{field('zip', 'Zip')}</div>
      <FormField label="Source"><select aria-label="Source" value={v.source} onChange={(e) => set('source', e.target.value)} className={inputCls}>{['Manual', 'Web form', 'Call', 'Text'].map((s) => <option key={s}>{s}</option>)}</select></FormField>
      <FormField label="Tags"><TagInput value={v.tags} onChange={(t) => set('tags', t)} placeholder="follow up, probate" /></FormField>
      <FormField label="Notes"><textarea aria-label="Notes" rows={2} value={v.notes} onChange={(e) => set('notes', e.target.value)} className="w-full resize-none rounded-lg border border-line bg-paper p-2 text-xs" /></FormField>
    </RecordFormDialog>
  )
}
