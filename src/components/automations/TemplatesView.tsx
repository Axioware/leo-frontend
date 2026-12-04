import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { SegmentedField } from '@/components/admin/SegmentedField'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { FormField, inputCls } from '@/components/forms/FormField'
import { MergeFieldTextarea } from '@/components/forms/MergeFieldTextarea'
import { adminMergeFields, desks } from '@/mocks/admin'
import { useAutomationsStore } from '@/stores/automations.store'
import { useUiStore } from '@/stores/ui.store'
import type { MsgTemplate, NoteTemplate, TaskTemplate } from '@/types/admin'

const uid = () => `t_${Math.random().toString(36).slice(2, 8)}`
const fmt = (f: string) => `{{${f}}}`
const msgSchema = z.object({ name: z.string().trim().min(1, 'Name it'), channel: z.enum(['sms', 'email']), desk: z.string(), subject: z.string(), body: z.string().trim().min(1, 'Write the message'), attachment: z.string().nullable() })
  .refine((v) => v.channel === 'sms' || v.subject.trim() !== '', { message: 'Email needs a subject', path: ['subject'] })
const ph = "Hi {{first_name|there}}, this is {{rep_first_name|our team}} with {{company}}, just got your request about {{property_address}}. When's a good time for a quick call? Reply STOP to opt out."

function Picker<T extends { id: string; name?: string; title?: string }>({ items, value, onChange, label }: { items: T[]; value: string; onChange: (id: string) => void; label: string }) {
  return <FormField label={label}><select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}><option value="">+ New Template</option>{items.map((i) => <option key={i.id} value={i.id}>{i.name ?? i.title}</option>)}</select></FormField>
}

function MessageForm() {
  const items = useAutomationsStore((s) => s.msgTemplates)
  const { upsert, remove } = useAutomationsStore.getState()
  const toast = useUiStore((s) => s.showToast)
  const [id, setId] = useState('')
  const [del, setDel] = useState(false)
  const cur = items.find((t) => t.id === id)
  const form = useForm<z.infer<typeof msgSchema>>({ resolver: zodResolver(msgSchema), mode: 'onChange', values: cur ? { name: cur.name, channel: cur.channel, desk: cur.desk, subject: cur.subject, body: cur.body, attachment: cur.attachment } : { name: '', channel: 'sms', desk: 'General', subject: '', body: '', attachment: null } })
  const { register, control, handleSubmit, watch, setValue, reset, formState: { errors, isValid } } = form
  const channel = watch('channel')
  const save = handleSubmit((v) => { const t: MsgTemplate = { id: cur?.id ?? uid(), ...v }; upsert('msgTemplates', t); toast('Simulated: template saved locally.'); setId(t.id) })
  return (
    <div className="space-y-4">
      <Picker items={items} value={id} onChange={setId} label="Template to edit" />
      <SettingsCard title={cur ? 'Edit template' : 'New template'} description="Merge fields fill in per seller. Type { to pick one." footer={<div className="flex items-center justify-between gap-3"><span className="text-[11px] text-muted">{items.length === 0 ? 'No templates yet, add this one and the team can insert it anywhere with /.' : `${items.length} saved. The team inserts them anywhere with /.`}</span><span className="flex gap-2">{cur && <button type="button" onClick={() => setDel(true)} className="h-9 rounded-lg border border-danger/50 px-3 text-xs text-danger">Delete</button>}<button type="button" disabled={!isValid} onClick={save} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">{cur ? 'Save template' : 'Add template'}</button></span></div>}>
        <FormField label="Template name" error={errors.name?.message}><input aria-label="Template name" {...register('name')} className={inputCls} /></FormField>
        <div className="grid gap-3 sm:grid-cols-2"><SegmentedField label="Send as" value={channel} onChange={(c) => setValue('channel', c, { shouldValidate: true })} options={[{ value: 'sms', label: 'SMS' }, { value: 'email', label: 'Email' }]} />
          <FormField label="Desk"><select aria-label="Desk" {...register('desk')} className={inputCls}>{desks.map((d) => <option key={d}>{d}</option>)}</select></FormField></div>
        {channel === 'email' && <FormField label="Subject" error={errors.subject?.message}><input aria-label="Subject" {...register('subject')} className={inputCls} /></FormField>}
        <FormField label="Text" error={errors.body?.message}><Controller control={control} name="body" render={({ field }) => <MergeFieldTextarea label="Text" rows={5} value={field.value} onChange={field.onChange} items={adminMergeFields} format={fmt} />} /><p className="mt-1 text-[10px] text-muted-2">Example: {ph}</p></FormField>
        <FormField label="Attachment (optional)"><span className="flex items-center gap-2 text-xs"><label className="cursor-pointer rounded-lg border border-line px-3 py-1.5 hover:bg-ink/10">Attach a file<input type="file" hidden aria-label="Attach a file" onChange={(e) => setValue('attachment', e.target.files?.[0]?.name ?? null, { shouldDirty: true })} /></label>{watch('attachment') ?? 'None (only the file name is stored)'}</span></FormField>
      </SettingsCard>
      <ConfirmDialog open={del} onOpenChange={setDel} title="Delete this template?" description="The team can no longer insert it with /." confirmLabel="Delete" onConfirm={() => { if (cur) remove('msgTemplates', cur.id); setId(''); reset() }} />
    </div>
  )
}

function NoteForm() {
  const items = useAutomationsStore((s) => s.noteTemplates)
  const { upsert, remove } = useAutomationsStore.getState()
  const [id, setId] = useState('')
  const cur = items.find((t) => t.id === id)
  const [draft, setDraft] = useState<NoteTemplate>({ id: '', name: '', prompt: '' })
  const v = cur ? { ...cur, ...(draft.id === cur.id ? draft : {}) } : draft
  const set = (p: Partial<NoteTemplate>) => setDraft({ ...v, ...p, id: cur?.id ?? '' })
  return (
    <div className="space-y-4"><Picker items={items} value={id} onChange={(x) => { setId(x); setDraft({ id: '', name: '', prompt: '' }) }} label="Template to edit" />
      <SettingsCard title="Note template" description="A prompt of questions the rep answers while writing a note." footer={<div className="flex justify-end gap-2">{cur && <button type="button" onClick={() => { remove('noteTemplates', cur.id); setId('') }} className="h-9 rounded-lg border border-danger/50 px-3 text-xs text-danger">Delete</button>}<button type="button" disabled={!v.name.trim() || !v.prompt.trim()} onClick={() => { const t = { ...v, id: cur?.id ?? uid() }; upsert('noteTemplates', t); setId(t.id) }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">{cur ? 'Save' : 'Add template'}</button></div>}>
        <FormField label="Name"><input aria-label="Note template name" value={v.name} onChange={(e) => set({ name: e.target.value })} className={inputCls} /></FormField>
        <FormField label="Prompt / questions"><textarea aria-label="Prompt" rows={4} value={v.prompt} onChange={(e) => set({ prompt: e.target.value })} className="w-full resize-none rounded-lg border border-line bg-paper p-2.5 text-xs" /></FormField>
      </SettingsCard></div>
  )
}

function TaskForm() {
  const items = useAutomationsStore((s) => s.taskTemplates)
  const { upsert, remove } = useAutomationsStore.getState()
  const [id, setId] = useState('')
  const cur = items.find((t) => t.id === id)
  const blank: TaskTemplate = { id: '', title: '', dueValue: 1, dueUnit: 'days', assignee: 'Lead owner', notes: '' }
  const [draft, setDraft] = useState<TaskTemplate>(blank)
  const v = cur && draft.id !== 'x' ? { ...cur, ...draft, id: cur.id } : draft
  const set = (p: Partial<TaskTemplate>) => setDraft({ ...(cur ?? blank), ...draft, ...p, id: cur?.id ?? '' })
  return (
    <div className="space-y-4"><Picker items={items} value={id} onChange={(x) => { setId(x); setDraft(blank) }} label="Template to edit" />
      <SettingsCard title="Task template" description="A reusable to-do with a default due time." footer={<div className="flex justify-end gap-2">{cur && <button type="button" onClick={() => { remove('taskTemplates', cur.id); setId('') }} className="h-9 rounded-lg border border-danger/50 px-3 text-xs text-danger">Delete</button>}<button type="button" disabled={!v.title.trim()} onClick={() => { const t = { ...v, id: cur?.id ?? uid() }; upsert('taskTemplates', t); setId(t.id) }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">{cur ? 'Save' : 'Add template'}</button></div>}>
        <FormField label="Title"><input aria-label="Task title" value={v.title} onChange={(e) => set({ title: e.target.value })} className={inputCls} /></FormField>
        <div className="grid gap-3 sm:grid-cols-3"><FormField label="Due in"><input type="number" min={0} aria-label="Due value" value={v.dueValue} onChange={(e) => set({ dueValue: Number(e.target.value) })} className={inputCls} /></FormField>
          <FormField label="Unit"><select aria-label="Due unit" value={v.dueUnit} onChange={(e) => set({ dueUnit: e.target.value as TaskTemplate['dueUnit'] })} className={inputCls}><option value="minutes">Minutes</option><option value="hours">Hours</option><option value="days">Days</option></select></FormField>
          <FormField label="Assignee rule"><select aria-label="Assignee rule" value={v.assignee} onChange={(e) => set({ assignee: e.target.value })} className={inputCls}>{['Lead owner', 'Acquisitions', 'Dispositions', 'TC', 'Manager'].map((a) => <option key={a}>{a}</option>)}</select></FormField></div>
        <FormField label="Notes"><textarea aria-label="Notes" rows={2} value={v.notes} onChange={(e) => set({ notes: e.target.value })} className="w-full resize-none rounded-lg border border-line bg-paper p-2.5 text-xs" /></FormField>
      </SettingsCard></div>
  )
}

export function TemplatesView({ sub }: { sub: string }) {
  return sub === 'notes' ? <NoteForm /> : sub === 'tasks' ? <TaskForm /> : <MessageForm />
}
