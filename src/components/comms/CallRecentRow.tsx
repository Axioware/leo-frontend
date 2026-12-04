import { Phone, PhoneIncoming, PhoneMissed, PhoneOutgoing, Voicemail } from 'lucide-react'
import { format } from 'date-fns'
import { Link } from 'react-router-dom'
import { formatDuration } from '@/lib/format'
import { ageOf } from '@/lib/inbox'
import { cn } from '@/lib/utils'
import type { CallRecord } from '@/types/comms'

interface Props { call: CallRecord; onCall: () => void; variant?: 'list' | 'compact'; onSelect?: () => void }

export function callTitle(c: CallRecord) { return c.name ?? `Caller ${c.phone}` }

export function CallRecentRow({ call: c, onCall, variant = 'list', onSelect }: Props) {
  const missed = c.outcome === 'missed'
  const Icon = missed ? PhoneMissed : c.outcome === 'voicemail_left' ? Voicemail : c.direction === 'out' ? PhoneOutgoing : PhoneIncoming
  return (
    <li className="group flex items-center gap-3 border-b border-line px-3 py-2.5" onClick={onSelect}>
      <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full bg-ink/10', missed ? 'text-danger' : c.direction === 'in' ? 'text-success' : 'text-muted')}><Icon className="size-4" aria-label={missed ? 'Missed call' : c.direction === 'out' ? 'Outgoing call' : 'Incoming call'} /></span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-[13px] font-semibold"><span className={cn('truncate', missed && 'text-danger')}>{callTitle(c)}</span>{!c.name && <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">Not saved</span>}</p>
        <p className="truncate text-[11px] text-muted">{variant === 'compact' ? `${format(c.at, 'MMM d')} · ${c.phone} · ${formatDuration(c.durationSec)}` : `${formatDuration(c.durationSec)} · ${ageOf(c.at)} · ${c.note}`}
          {variant === 'compact' && c.leadId && <Link to={`/leads/${c.leadId}`} onClick={(e) => e.stopPropagation()} className="ml-2 rounded bg-brand/15 px-1.5 py-0.5 text-[9px] text-brand">Lead ▸</Link>}</p>
      </div>
      <button type="button" aria-label={`Call ${callTitle(c)} (simulated)`} onClick={(e) => { e.stopPropagation(); onCall() }} className="flex size-8 shrink-0 items-center justify-center rounded-full bg-success text-white"><Phone className="size-4" aria-hidden /></button>
    </li>
  )
}
