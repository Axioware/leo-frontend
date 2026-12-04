import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { CopyField } from '@/components/admin/CopyField'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { SegmentedField } from '@/components/admin/SegmentedField'
import { FormField, inputCls } from '@/components/forms/FormField'
import { webformFills } from '@/mocks/admin'
import type { Webform, WebformQuestion } from '@/types/admin'

const types: WebformQuestion['type'][] = ['text', 'phone', 'email', 'address', 'select', 'textarea', 'consent']

/** [INFERRED] Form builder with a live preview. Nothing is hosted. */
export function WebformBuilder({ form, onChange }: { form: Webform; onChange: (f: Webform) => void }) {
  const set = (p: Partial<Webform>) => onChange({ ...form, ...p })
  const q = (id: string, p: Partial<WebformQuestion>) => set({ questions: form.questions.map((x) => (x.id === id ? { ...x, ...p } : x)) })
  const move = (i: number, d: number) => { const n = [...form.questions]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); set({ questions: n }) }
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <div className="space-y-4">
        <SettingsCard title="Form">
          <FormField label="Name" error={form.name.trim() ? undefined : 'Name it'}><input aria-label="Webform name" value={form.name} onChange={(e) => set({ name: e.target.value })} className={inputCls} /></FormField>
          <FormField label="Title"><input aria-label="Form title" value={form.title} onChange={(e) => set({ title: e.target.value })} className={inputCls} /></FormField>
          <FormField label="Description"><textarea aria-label="Description" rows={2} value={form.description} onChange={(e) => set({ description: e.target.value })} className="w-full resize-none rounded-lg border border-line bg-paper p-2 text-xs" /></FormField>
          <div className="grid gap-3 sm:grid-cols-2"><FormField label="Vendor"><select aria-label="Vendor" value={form.vendor} onChange={(e) => set({ vendor: e.target.value })} className={inputCls}>{['LeadStream', 'HomeSignal', 'Search Brand'].map((v) => <option key={v}>{v}</option>)}</select></FormField><FormField label="Source"><input aria-label="Source" value={form.source} onChange={(e) => set({ source: e.target.value })} className={inputCls} /></FormField></div>
          <FormField label="Thank-you message"><input aria-label="Thank-you message" value={form.thanks} onChange={(e) => set({ thanks: e.target.value })} className={inputCls} /></FormField>
          <SegmentedField label="Status" value={form.active ? 'active' : 'draft'} onChange={(v) => set({ active: v === 'active' })} options={[{ value: 'draft', label: 'Draft' }, { value: 'active', label: 'Active' }]} />
          <FormField label="Shareable link"><CopyField label="Webform link" value={form.link} /></FormField>
        </SettingsCard>
        <SettingsCard title="Questions" right={<button type="button" onClick={() => set({ questions: [...form.questions, { id: `q_${Date.now()}`, label: 'New question', type: 'text', fills: 'notes' }] })} className="text-xs text-brand">+ Add question</button>}>
          {form.questions.map((x, i) => (
            <div key={x.id} className="space-y-2 rounded-lg border border-line p-3">
              <div className="flex items-center gap-2"><input aria-label={`Question ${i + 1}`} value={x.label} onChange={(e) => q(x.id, { label: e.target.value })} className="h-8 flex-1 rounded-md border border-line bg-paper px-2 text-xs" />
                <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="disabled:opacity-30"><ArrowUp className="size-3.5" /></button><button type="button" aria-label="Move down" disabled={i === form.questions.length - 1} onClick={() => move(i, 1)} className="disabled:opacity-30"><ArrowDown className="size-3.5" /></button>
                <button type="button" aria-label="Remove question" onClick={() => set({ questions: form.questions.filter((y) => y.id !== x.id) })} className="text-muted-2 hover:text-danger"><Trash2 className="size-3.5" /></button></div>
              <div className="grid grid-cols-2 gap-2"><select aria-label="Type" value={x.type} onChange={(e) => q(x.id, { type: e.target.value as WebformQuestion['type'] })} className="h-8 rounded-md border border-line bg-paper px-1 text-xs">{types.map((t) => <option key={t}>{t}</option>)}</select>
                <select aria-label="Fills this field" value={x.fills} onChange={(e) => q(x.id, { fills: e.target.value })} className="h-8 rounded-md border border-line bg-paper px-1 text-xs">{webformFills.map((f) => <option key={f}>{f}</option>)}</select></div>
            </div>
          ))}
        </SettingsCard>
      </div>
      <SettingsCard title="Preview" description="What a seller sees on the hosted page (not hosted in the demo)."><div className="space-y-3 rounded-xl bg-white p-4 text-slate-800"><h3 className="text-base font-bold">{form.title || 'Form title'}</h3><p className="text-xs text-slate-500">{form.description}</p>
        {form.questions.map((x) => <label key={x.id} className="block text-xs font-medium">{x.label}{x.type === 'textarea' ? <textarea className="mt-1 w-full rounded border border-slate-300 p-1.5" rows={2} readOnly /> : x.type === 'consent' ? <span className="mt-1 flex items-center gap-2 font-normal"><input type="checkbox" readOnly /> I agree to be contacted.</span> : <input className="mt-1 h-8 w-full rounded border border-slate-300 px-2" readOnly />}</label>)}
        <button type="button" disabled className="h-9 rounded bg-blue-600 px-4 text-xs text-white">Submit</button></div></SettingsCard>
    </div>
  )
}
