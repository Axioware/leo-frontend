import { X } from 'lucide-react'
import type { UseFormRegister } from 'react-hook-form'
import type { FollowUpFormValues } from '@/components/blast/followUpSchema'

interface Props { index: number; register: UseFormRegister<FollowUpFormValues>; channel: 'text' | 'email'; onChannel: (c: 'text' | 'email') => void; onRemove: () => void; canRemove: boolean; error?: string }

export function FollowUpStepRow({ index, register, channel, onChannel, onRemove, canRemove, error }: Props) {
  return (
    <div className="space-y-2 rounded-lg border border-line bg-paper/40 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded bg-brand/20 px-2 py-0.5 text-[10px] font-bold text-brand">Step {index + 1}</span>
        <input type="number" min={1} aria-label={`Step ${index + 1} minutes after the blast`} {...register(`steps.${index}.delayMinutes`, { valueAsNumber: true })} className="h-8 w-24 rounded-md border border-line bg-paper px-2 text-xs" /><span className="text-[11px] text-muted">minutes after the blast</span>
        <div role="radiogroup" aria-label="Channel" className="ml-auto inline-flex rounded-lg border border-line p-0.5">{(['text', 'email'] as const).map((c) => <button key={c} type="button" role="radio" aria-checked={channel === c} onClick={() => onChannel(c)} className={`rounded-md px-2.5 py-0.5 text-[11px] capitalize ${channel === c ? 'bg-brand-strong text-white' : 'text-muted'}`}>{c}</button>)}</div>
        <button type="button" aria-label={`Remove step ${index + 1}`} disabled={!canRemove} onClick={onRemove} className="rounded p-1 text-muted hover:text-danger disabled:opacity-30"><X className="size-4" /></button>
      </div>
      {channel === 'email' && <input aria-label={`Step ${index + 1} subject`} placeholder="Subject" {...register(`steps.${index}.subject`)} className="h-8 w-full rounded-md border border-line bg-paper px-2 text-xs" />}
      <textarea aria-label={`Step ${index + 1} message`} rows={2} placeholder="Still available, {{deal_address}}. Want the numbers?" {...register(`steps.${index}.body`)} className="w-full resize-none rounded-md border border-line bg-paper p-2 text-xs" />
      {error && <p className="text-[10px] text-danger">{error}</p>}
    </div>
  )
}
