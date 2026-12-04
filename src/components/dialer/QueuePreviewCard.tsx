import { useState } from 'react'
import { ChevronDown, ListChecks } from 'lucide-react'
import { CardShell } from '@/components/dialer/FormRow'
import { useDialerPreview } from '@/components/dialer/useDialerPreview'
import { cn } from '@/lib/utils'

export function QueuePreviewCard() {
  const p = useDialerPreview()
  const [open, setOpen] = useState(false)
  const row = (label: string, n: number) => <li key={label} className="flex items-center justify-between border-b border-line py-2 text-xs last:border-0"><span className="text-muted">{label}</span><span className={n ? 'font-semibold tabular-nums' : 'text-muted-2'}>{n || '—'}</span></li>
  return (
    <CardShell icon={ListChecks} title="Preview" subtitle="Who Atlas would dial if you started now.">
      <ul aria-live="polite">
        {row('Ready now', p.buckets.ready)}{row('Waiting for their next try', p.buckets.waiting)}{row('Resting after a conversation', p.buckets.resting)}{row('Used all their tries', p.buckets.exhausted)}{row('Call back at a set time', p.buckets.callback)}
        <li className="border-b border-line py-2 text-xs">
          <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between"><span className="flex items-center gap-1 text-muted">Can't call<ChevronDown className={cn('size-3 transition-transform', open && 'rotate-180')} aria-hidden /></span><span className={p.buckets.cant ? 'font-semibold tabular-nums' : 'text-muted-2'}>{p.buckets.cant || '—'}</span></button>
          {/* [INFERRED] reasons list */}
          {open && <ul className="mt-1 space-y-0.5 pl-3 text-[11px] text-muted">{['no phone', 'DNC', 'wrong number'].map((r) => <li key={r} className="flex justify-between"><span className="capitalize">{r}</span><span>{p.cantReasons[r] ?? 0}</span></li>)}</ul>}
        </li>
        {row('Can get a voicemail', p.voicemail)}
      </ul>
    </CardShell>
  )
}
