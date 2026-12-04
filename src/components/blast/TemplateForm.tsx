import { useRef } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { templateSchema, type TemplateFormValues } from '@/components/blast/followUpSchema'
import { MergeFieldChips } from '@/components/comms/MergeFieldChips'
import { MergeFieldPicker } from '@/components/comms/MergeFieldPicker'
import { useTokenPicker } from '@/components/comms/useTokenPicker'
import { SegmentedControl } from '@/components/ui-shared/SegmentedControl'
import { allMergeFields, type MergeContext } from '@/lib/merge-fields'
import type { MessageTemplate } from '@/types/comms'

interface Props { initial?: MessageTemplate; context: MergeContext; onSave: (t: Omit<MessageTemplate, 'id'>) => void; onCancel: () => void }

export function TemplateForm({ initial, context, onSave, onCancel }: Props) {
  const { register, handleSubmit, watch, setValue, formState: { isValid } } = useForm<TemplateFormValues>({
    resolver: zodResolver(templateSchema), mode: 'onChange', defaultValues: { name: initial?.name ?? '', channel: initial?.channel ?? 'text', subject: initial?.subject ?? '', body: initial?.body ?? '' },
  })
  const area = useRef<HTMLTextAreaElement | null>(null)
  const { ref: bodyRef, ...bodyReg } = register('body')
  const body = watch('body')
  const channel = watch('channel')
  const picker = useTokenPicker({ text: body, setText: (t) => setValue('body', t, { shouldValidate: true }), trigger: '{', items: allMergeFields.map((f) => ({ id: f, label: `{{${f}}}`, insert: `{{${f}}}` })) })
  const insertAtCursor = (token: string) => {
    const el = area.current
    const pos = el?.selectionStart ?? body.length
    setValue('body', body.slice(0, pos) + token + body.slice(pos), { shouldValidate: true })
  }
  return (
    <form onSubmit={handleSubmit((v) => onSave({ name: v.name, channel: v.channel, subject: v.channel === 'email' ? v.subject : undefined, body: v.body }))} className="space-y-3 rounded-xl border border-line bg-surface p-4" aria-label={initial ? 'Edit template' : 'New template'}>
      <h3 className="text-sm font-semibold">{initial ? 'Edit template' : 'New template'}</h3>
      <input aria-label="Template name" placeholder="Name it, e.g. Cash buyer, quick numbers" {...register('name')} className="h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs" />
      <div className="flex items-center gap-2 text-xs text-muted">Sent as<SegmentedControl<'text' | 'email'> label="Sent as" value={channel} onChange={(c) => setValue('channel', c, { shouldValidate: true })} options={[{ value: 'text', label: 'Text' }, { value: 'email', label: 'Email' }]} /></div>
      {channel === 'email' && <input aria-label="Subject" placeholder="Subject" {...register('subject')} className="h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs" />}
      <div className="relative">
        <textarea aria-label="Message" rows={4} placeholder="{{deal_address}} - ARV {{deal_arv}}, rehab {{deal_rehab}}, asking {{deal_price}}." {...bodyReg} ref={(el) => { bodyRef(el); area.current = el }} onKeyDown={(e) => { picker.onKeyDown(e) }} className="w-full resize-y rounded-lg border border-line bg-paper p-2.5 text-xs" />
        {picker.open && <MergeFieldPicker items={picker.items} active={picker.active} onPick={picker.pick} label="Merge fields" />}
      </div>
      <p className="text-[11px] text-muted">Merge fields: type {'{'} in a box to pick one, or point at one to see what it fills in</p>
      <MergeFieldChips context={context} onInsert={insertAtCursor} />
      <p className="text-[10px] text-muted-2">The deal's Additional Details work too, as {'{{cf:field}}'}: type {'{'} and the field's name to pick one.</p>
      <div className="flex items-center justify-end gap-2">
        {!isValid && <span className="mr-auto text-[11px] text-danger">Before it can save, name it and write the message.</span>}
        <button type="button" onClick={onCancel} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button>
        <button type="submit" disabled={!isValid} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Save</button>
      </div>
    </form>
  )
}
