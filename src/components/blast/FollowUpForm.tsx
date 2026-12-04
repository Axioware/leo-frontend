import { useRef } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useFieldArray, useForm } from 'react-hook-form'
import { FollowUpStepRow } from '@/components/blast/FollowUpStepRow'
import { followUpSchema, type FollowUpFormValues } from '@/components/blast/followUpSchema'
import { MergeFieldChips } from '@/components/comms/MergeFieldChips'
import type { MergeContext } from '@/lib/merge-fields'
import type { FollowUp } from '@/types/comms'

interface Props { initial?: FollowUp; context: MergeContext; onSave: (v: Omit<FollowUp, 'id'>) => void; onCancel: () => void }

export function FollowUpForm({ initial, context, onSave, onCancel }: Props) {
  const { register, control, handleSubmit, watch, setValue, formState: { isValid, errors } } = useForm<FollowUpFormValues>({
    resolver: zodResolver(followUpSchema), mode: 'onChange',
    defaultValues: initial ? { name: initial.name, stopOnReply: initial.stopOnReply, steps: initial.steps.map((s) => ({ channel: s.channel, subject: s.subject, delayMinutes: s.delayMinutes, body: s.body })) } : { name: '', stopOnReply: true, steps: [{ channel: 'text', delayMinutes: 1440, body: '' }] },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'steps' })
  const steps = watch('steps')
  const last = useRef(0)
  const submit = handleSubmit((v) => onSave({ name: v.name, stopOnReply: v.stopOnReply, steps: v.steps.map((s, i) => ({ id: `step${i}`, ...s })) }))
  const insert = (token: string) => { const i = last.current; setValue(`steps.${i}.body`, `${steps[i]?.body ?? ''}${token}`, { shouldValidate: true }) }
  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-line bg-surface p-4" aria-label={initial ? 'Edit follow-up' : 'New follow-up'}>
      <h3 className="text-sm font-semibold">{initial ? 'Edit follow-up' : 'New follow-up'}</h3>
      <input aria-label="Follow-up name" placeholder="Name it, e.g. Two-touch buyer chase" {...register('name')} className="h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs" />
      <label className="flex items-center gap-2 text-xs"><input type="checkbox" {...register('stopOnReply')} className="accent-[var(--brand-strong)]" />Stop when the buyer replies</label>
      <div className="space-y-2" onFocus={(e) => { const m = (e.target as HTMLElement).getAttribute('aria-label')?.match(/Step (\d+) message/); if (m) last.current = Number(m[1]) - 1 }}>
        {fields.map((f, i) => (
          <FollowUpStepRow key={f.id} index={i} register={register} channel={steps[i]?.channel ?? 'text'} onChannel={(c) => setValue(`steps.${i}.channel`, c)} onRemove={() => remove(i)} canRemove={fields.length > 1} error={errors.steps?.[i]?.body?.message ?? errors.steps?.[i]?.delayMinutes?.message} />
        ))}
      </div>
      <button type="button" onClick={() => append({ channel: 'text', delayMinutes: (steps.at(-1)?.delayMinutes ?? 0) + 1440, body: '' })} className="text-xs text-brand hover:underline">Add a step</button>
      <div><p className="mb-1 text-[11px] text-muted">Merge fields: click one to add it to the step you last typed in, or point at one to see what it fills in.</p><MergeFieldChips context={context} onInsert={insert} /></div>
      <div className="flex items-center justify-end gap-2">
        {!isValid && <span className="mr-auto text-[11px] text-danger">Before it can save, name it and write step 1's message.</span>}
        <button type="button" onClick={onCancel} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button>
        <button type="submit" disabled={!isValid} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Save</button>
      </div>
    </form>
  )
}
