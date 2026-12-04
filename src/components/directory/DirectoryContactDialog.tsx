import { useEffect, useState } from 'react'
import { Star } from 'lucide-react'
import { z } from 'zod'
import { FormField, inputCls } from '@/components/forms/FormField'
import { RecordFormDialog } from '@/components/forms/RecordFormDialog'
import { TagInput, MAX_TAGS, MAX_TAG_LEN } from '@/components/forms/TagInput'
import { categoryLabels, categoryOrder } from '@/mocks/records'
import { useDirectoryStore } from '@/stores/directory.store'
import { useUiStore } from '@/stores/ui.store'
import type { DirectoryCategory, DirectoryContact } from '@/types/records'

const schema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string(), company: z.string(), phone: z.string().refine((v) => v.trim() === '' || /^[\d\s()+.-]{7,}$/.test(v), 'Enter a valid phone number'),
  email: z.string().refine((v) => v.trim() === '' || z.email().safeParse(v.trim()).success, 'Enter a valid email'), website: z.string(), address: z.string(), city: z.string(), county: z.string(), state: z.string(),
  tags: z.array(z.string().max(MAX_TAG_LEN, 'Tags are 40 characters at most')).max(MAX_TAGS, 'At most 20 tags'), notes: z.string(),
})
type Values = z.infer<typeof schema>
const blank: Values = { firstName: '', lastName: '', company: '', phone: '', email: '', website: '', address: '', city: '', county: '', state: '', tags: [], notes: '' }

interface Props { open: boolean; onOpenChange: (o: boolean) => void; category: DirectoryCategory; editing: DirectoryContact | null }

export function DirectoryContactDialog({ open, onOpenChange, category, editing }: Props) {
  const { add, update } = useDirectoryStore.getState()
  const toast = useUiStore((s) => s.showToast)
  const [v, setV] = useState<Values>(blank)
  const [cat, setCat] = useState<DirectoryCategory>(category)
  const [fav, setFav] = useState(false)
  const [touched, setTouched] = useState(false)
  useEffect(() => { if (open) { setV(editing ? { firstName: editing.firstName, lastName: editing.lastName, company: editing.company, phone: editing.phone, email: editing.email, website: editing.website, address: editing.address, city: editing.city, county: editing.county, state: editing.state, tags: editing.tags, notes: editing.notes } : blank); setCat(editing?.category ?? category); setFav(editing?.favorite ?? false); setTouched(false) } }, [open, editing, category])
  const parsed = schema.safeParse(v)
  const err: Record<string, string> = {}
  if (!parsed.success) for (const i of parsed.error.issues) err[String(i.path[0])] ??= i.message
  const set = <K extends keyof Values>(k: K, val: Values[K]) => setV((x) => ({ ...x, [k]: val }))
  const f = (k: Exclude<keyof Values, 'tags' | 'notes'>, label: string, ph: string) => <FormField label={label} error={touched ? err[k] : undefined}><input aria-label={label} placeholder={ph} value={v[k]} onChange={(e) => set(k, e.target.value)} className={inputCls} /></FormField>
  const unknownToAssign = editing?.category === 'unknown'
  return (
    <RecordFormDialog open={open} onOpenChange={onOpenChange} wide title={editing ? 'Edit contact' : 'Add contact'} submitLabel={editing ? 'Save contact' : 'Add contact'}
      headerRight={<button type="button" aria-label="Favorite" aria-pressed={fav} onClick={() => setFav((x) => !x)} className="rounded p-1.5 hover:bg-ink/10"><Star className={`size-4 ${fav ? 'fill-amber-400 text-amber-400' : 'text-muted'}`} /></button>}
      onSubmit={() => {
        setTouched(true)
        if (unknownToAssign && cat !== 'unknown') { update(editing!.id, { category: cat }); toast('Contact moved'); onOpenChange(false); return }
        if (!parsed.success) return
        const d = parsed.data
        if (editing) update(editing.id, { ...d, category: cat, favorite: fav }); else add({ ...d, category: cat, favorite: fav, phoneType: 'Unknown' })
        toast(editing ? 'Contact saved' : 'Contact added'); onOpenChange(false)
      }}>
      <div className="grid gap-3 sm:grid-cols-2">{f('firstName', 'First name', 'Jane')}{f('lastName', 'Last name', 'Cashbuyer')}{f('company', 'Company', 'Sunrise Capital LLC')}{f('phone', 'Phone', '(555) 123-4567')}{f('email', 'Email', 'jane@company.com')}{f('website', 'Website', 'sunrisephoto.com')}</div>
      {f('address', 'Address', '123 Main St, Suite 200')}
      <div className="grid gap-3 sm:grid-cols-3">{f('city', 'City', 'Tampa')}{f('county', 'County', 'Hillsborough')}{f('state', 'State', 'FL')}</div>
      <FormField label="Tags" hint="Separate with commas. 20 tags, 40 characters each." error={touched ? err.tags : undefined}><TagInput value={v.tags} onChange={(t) => set('tags', t)} placeholder="sec 8, fix & flip, mobile homes" /></FormField>
      <FormField label="Notes"><textarea aria-label="Notes" rows={2} placeholder="Buy box, funding, closing quirks…" value={v.notes} onChange={(e) => set('notes', e.target.value)} className="w-full resize-none rounded-lg border border-line bg-paper p-2 text-xs" /></FormField>
      <FormField label="Category"><select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value as DirectoryCategory)} className={inputCls}>{categoryOrder.map((c) => <option key={c} value={c}>{categoryLabels[c]}</option>)}</select></FormField>
    </RecordFormDialog>
  )
}
