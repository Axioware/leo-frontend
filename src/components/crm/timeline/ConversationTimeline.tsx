import { useEffect, useRef, useState } from 'react'
import { format, isSameDay, subDays } from 'date-fns'
import { ArrowRightLeft, Calendar, Check, ChevronDown, FileSignature, Mail, Pause, Phone, Play, StickyNote, UserRound, Zap } from 'lucide-react'
import { Avatar } from '@/components/crm/Avatar'
import { personName } from '@/mocks/management/people'
import { demoNow } from '@/mocks/now'
import { cn } from '@/lib/utils'
import type { EventVariant, TimelineItem } from '@/types/crm'

export function TimelineDayDivider({ at }: { at: number }) {
  const now = demoNow()
  const label = isSameDay(at, now) ? 'TODAY' : isSameDay(at, subDays(now, 1)) ? 'YESTERDAY' : format(at, 'EEE, MMM d').toUpperCase()
  return (
    <div className="flex items-center gap-3 py-2" role="separator" aria-label={label}>
      <span className="h-px flex-1 bg-line" /><span className="text-[10px] font-semibold tracking-widest text-muted">{label} PT</span><span className="h-px flex-1 bg-line" />
    </div>
  )
}

const pillStyle: Record<EventVariant, string> = {
  neutral: 'bg-ink/5 text-muted', stage: 'bg-brand/10 text-brand-soft', person: 'bg-violet-500/10 text-violet-300', automation: 'bg-amber-500/10 text-amber-300',
  success: 'bg-success/15 text-success', contract: 'bg-emerald-500/10 text-emerald-300',
}
const pillIcon = { neutral: Calendar, stage: ArrowRightLeft, person: UserRound, automation: Zap, success: Check, contract: FileSignature } as const

export function SystemEventPill({ text, variant, at }: { text: string; variant: EventVariant; at: number }) {
  const Icon = pillIcon[variant]
  return (
    <div className="flex justify-center py-1"><span className={cn('inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1 text-[11px]', pillStyle[variant])}><Icon className="size-3 shrink-0" aria-hidden /><span className="truncate">{text}</span><span className="text-muted-2">· {format(at, 'h:mm a')} PT</span></span></div>
  )
}

export function MessageBubble({ item }: { item: Extract<TimelineItem, { kind: 'message' }> }) {
  const out = item.direction === 'out'
  return (
    <div className={cn('flex py-1', out ? 'justify-end' : 'justify-start')}>
      <div className={cn('max-w-[80%] rounded-2xl px-3 py-2 text-xs', out ? 'rounded-br-sm bg-brand-strong text-white' : 'rounded-bl-sm bg-ink/10')}>
        {item.channel === 'email' && <p className="mb-1 flex items-center gap-1 font-semibold"><Mail className="size-3" aria-hidden />{item.subject}</p>}
        <p className="whitespace-pre-wrap">{item.text}</p>
        <p className={cn('mt-1 text-[10px]', out ? 'text-white/70' : 'text-muted')}>{out ? 'You' : 'Seller'} · {format(item.at, 'h:mm a')}{item.status && ` · ${item.status}`}</p>
      </div>
    </div>
  )
}

/** INFERRED: the call card layout (recording bar, collapsible transcript) was not observed in the reference. */
export function CallEventCard({ item }: { item: Extract<TimelineItem, { kind: 'call' }> }) {
  const [open, setOpen] = useState(false)
  const [playing, setPlaying] = useState(false)
  const mins = Math.floor(item.durationSec / 60)
  return (
    <div className="my-2 rounded-xl border border-line bg-surface p-3 text-xs">
      <div className="flex items-center gap-2"><Phone className="size-3.5 text-success" aria-hidden /><span className="font-medium">{item.direction === 'out' ? 'Outbound' : 'Inbound'} call</span><span className="text-muted">· {mins}m {item.durationSec % 60}s · {format(item.at, 'h:mm a')}</span><span className="ml-auto flex items-center gap-1.5"><Avatar id={item.repId} size={18} />{personName(item.repId)}</span></div>
      {item.recording && (
        <div className="mt-2 flex items-center gap-2 rounded-lg bg-paper/60 px-2 py-1.5">
          <button type="button" aria-label={playing ? 'Pause recording' : 'Play recording'} onClick={() => setPlaying((p) => !p)} className="flex size-6 items-center justify-center rounded-full bg-brand-strong text-white">{playing ? <Pause className="size-3" /> : <Play className="size-3" />}</button>
          <span className="h-1 flex-1 rounded-full bg-ink/10"><span className="block h-full w-1/3 rounded-full bg-brand" /></span><span className="text-[10px] text-muted">Recording</span>
        </div>
      )}
      {item.transcript && (
        <div className="mt-2"><button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex items-center gap-1 text-brand"><ChevronDown className={cn('size-3 transition-transform', !open && '-rotate-90')} />Transcript</button>
          {open && <ul className="mt-1 space-y-1 text-muted">{item.transcript.map((l, i) => <li key={i}>{l}</li>)}</ul>}</div>
      )}
    </div>
  )
}

export function NoteCard({ text, at, author }: { text: string; at: number; author: string }) {
  return <div className="my-1 rounded-xl border border-orange-500/30 bg-orange-500/10 px-3 py-2 text-xs"><p className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-orange-300"><StickyNote className="size-3" aria-hidden />Team note · {author} · {format(at, 'MMM d, h:mm a')}</p><p className="whitespace-pre-wrap">{text}</p></div>
}

export function ConversationTimeline({ items }: { items: TimelineItem[] }) {
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [items.length])
  const out: React.ReactNode[] = []
  let lastDay = ''
  for (const it of items) {
    const day = format(it.at, 'yyyy-MM-dd')
    if (day !== lastDay) { out.push(<TimelineDayDivider key={`d${day}`} at={it.at} />); lastDay = day }
    out.push(
      it.kind === 'system' ? <SystemEventPill key={it.id} text={it.text} variant={it.variant} at={it.at} />
        : it.kind === 'message' ? <MessageBubble key={it.id} item={it} />
          : it.kind === 'call' ? <CallEventCard key={it.id} item={it} />
            : <NoteCard key={it.id} text={it.text} at={it.at} author={personName(it.authorId, 'Team')} />,
    )
  }
  if (items.length === 0) return <p className="py-10 text-center text-xs text-muted">Nothing here yet.</p>
  return <div className="py-2">{out}<div ref={end} /></div>
}
