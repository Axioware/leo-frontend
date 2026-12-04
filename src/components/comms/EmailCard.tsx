import { useState } from 'react'
import { ChevronDown, Mail } from 'lucide-react'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'
import type { TimelineEvent } from '@/types/comms'

export function EmailCard({ event, faded }: { event: Extract<TimelineEvent, { kind: 'email' }>; faded?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={cn('mx-auto my-2 max-w-md rounded-xl border border-line bg-surface p-3 text-xs transition-opacity', faded && 'opacity-45')}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2 text-left">
        <Mail className="size-3.5 shrink-0 text-brand" aria-hidden /><span className="flex-1 truncate font-medium">{event.subject}</span><span className="text-[10px] text-muted">{format(event.at, 'MMM d')}</span>
        <ChevronDown className={cn('size-3.5 text-muted transition-transform', !open && '-rotate-90')} aria-hidden />
      </button>
      <p className="mt-1 text-[10px] text-muted">from {event.from} · to {event.to || '—'}</p>
      {open ? <p className="mt-2 whitespace-pre-wrap text-[11.5px]">{event.body}</p> : <p className="mt-1 line-clamp-1 text-[11px] text-muted">{event.body}</p>}
    </div>
  )
}
