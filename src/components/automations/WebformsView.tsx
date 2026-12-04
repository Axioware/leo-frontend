import { useState } from 'react'
import { FileInput } from 'lucide-react'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { SaveBar } from '@/components/admin/SaveBar'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { WebformBuilder } from '@/components/automations/WebformBuilder'
import { useAutomationsStore } from '@/stores/automations.store'
import { cn } from '@/lib/utils'
import type { Webform } from '@/types/admin'

const newForm = (): Webform => ({ id: `wf_${Date.now()}`, name: 'New webform', title: 'Tell us about your property', description: 'We will contact you within the hour.', vendor: 'LeadStream', source: 'Webform', thanks: 'Thanks! We will be in touch.', active: false, link: `https://demo.invalid/f/${Math.random().toString(36).slice(2, 8)}`,
  questions: [{ id: 'q1', label: 'Your name', type: 'text', fills: 'first_name' }, { id: 'q2', label: 'Phone', type: 'phone', fills: 'phone' }, { id: 'q3', label: 'Property address', type: 'address', fills: 'street' }] })

export function WebformsView() {
  const forms = useAutomationsStore((s) => s.webforms)
  const { upsert, remove } = useAutomationsStore.getState()
  const [id, setId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Webform | null>(null)
  const [del, setDel] = useState(false)
  const open = (f: Webform) => { setId(f.id); setDraft(f) }
  const create = () => { const f = newForm(); upsert('webforms', f); open(f) }
  const saved = forms.find((f) => f.id === id)
  return (
    <div className="flex flex-col gap-4 lg:flex-row">
      <aside aria-label="Webforms" className="w-full shrink-0 space-y-2 lg:w-[240px]">
        <button type="button" onClick={create} className="h-9 w-full rounded-lg bg-brand-strong text-xs font-medium text-white">+ New webform</button>
        {forms.length === 0 ? <p className="p-3 text-xs text-muted">No webforms yet.</p> : <ul className="space-y-1">{forms.map((f) => <li key={f.id}><button type="button" onClick={() => open(f)} className={cn('w-full rounded-lg px-3 py-2 text-left text-xs', id === f.id ? 'bg-brand/15' : 'hover:bg-ink/5')}>{f.name}</button></li>)}</ul>}
      </aside>
      <div className="min-w-0 flex-1 space-y-4">
        {draft && saved ? (<>
          <WebformBuilder form={draft} onChange={setDraft} />
          <SaveBar dirty={JSON.stringify(draft) !== JSON.stringify(saved)} disabled={!draft.name.trim()} onSave={() => upsert('webforms', draft)} sticky />
          <button type="button" onClick={() => setDel(true)} className="text-xs text-danger">Delete webform</button>
          <ConfirmDialog open={del} onOpenChange={setDel} title="Delete this webform?" description="Its link stops working (it never worked in the demo)." confirmLabel="Delete" onConfirm={() => { remove('webforms', draft.id); setId(null); setDraft(null) }} />
        </>) : (
          <SettingsCard title="Make a form, get a link" icon={FileInput} description="Atlas hosts a page for your form. Questions map to lead fields, you pick the vendor and source, and you share the link.">
            <p className="text-xs text-muted">Every fill goes through the same lead intake as your webhooks: the round robin, your lead filters and the lead alerts all apply.</p>
            <button type="button" onClick={create} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">New webform</button>
          </SettingsCard>
        )}
      </div>
    </div>
  )
}
