import { useState } from 'react'
import { PhoneIncoming, PhoneMissed, PhoneOutgoing, Play } from 'lucide-react'
import { format } from 'date-fns'
import { Waveform } from '@/components/comms/Waveform'
import { useSimulatedToast } from '@/components/comms/useSimulatedToast'
import { formatDuration } from '@/lib/format'
import { userById } from '@/mocks/comms/lines'
import { cn } from '@/lib/utils'
import type { CallOutcome, TimelineEvent } from '@/types/comms'

type CallEvent = Extract<TimelineEvent, { kind: 'call' }>
const outcomeLabel: Record<CallOutcome, string> = { answered: 'Answered', no_answer: 'No answer', voicemail_left: 'Voicemail left', busy: 'Busy', missed: 'Missed' }

export function CallEventCard({ event, faded }: { event: CallEvent; faded?: boolean }) {
  const [open, setOpen] = useState(false)
  const simulated = useSimulatedToast()
  const missed = event.outcome === 'missed'
  const Icon = missed ? PhoneMissed : event.direction === 'out' ? PhoneOutgoing : PhoneIncoming
  return (
    <div className={cn('mx-auto my-2 max-w-sm rounded-xl border border-line bg-surface px-3 py-2 text-xs transition-opacity', faded && 'opacity-45')}>
      <div className="flex items-center gap-2">
        <Icon className={cn('size-3.5 shrink-0', missed ? 'text-danger' : event.direction === 'out' ? 'text-muted' : 'text-success')} aria-hidden />
        <span className={cn('font-medium', missed && 'text-danger')}>{missed ? 'Missed call' : `${event.direction === 'out' ? 'Outgoing' : 'Incoming'} call`}{event.durationSec > 0 && ` · ${formatDuration(event.durationSec)}`}</span>
        <span className="rounded-full bg-ink/10 px-2 py-0.5 text-[10px] text-muted">{outcomeLabel[event.outcome]}</span>
        <span className="ml-auto text-[10px] text-muted">{userById(event.byId)?.name.split(' ')[0] ?? ''} · {format(event.at, 'h:mm a')}</span>
      </div>
      {event.hasRecording && (
        <div className="mt-2">
          <button type="button" aria-expanded={open} onClick={() => { setOpen((o) => !o); simulated('no audio. The recording is a visual stub.') }} className="inline-flex items-center gap-1 text-brand"><Play className="size-3" aria-hidden />Play recording</button>
          {open && <Waveform className="mt-1.5" />}
        </div>
      )}
    </div>
  )
}
