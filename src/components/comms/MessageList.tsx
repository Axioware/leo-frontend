import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown } from 'lucide-react'
import { format } from 'date-fns'
import { AppointmentEventCard } from '@/components/comms/AppointmentEventCard'
import { CallEventCard } from '@/components/comms/CallEventCard'
import { DateSeparator } from '@/components/comms/DateSeparator'
import { EmailCard } from '@/components/comms/EmailCard'
import { MessageBubble } from '@/components/comms/MessageBubble'
import { VoicemailCard } from '@/components/comms/VoicemailCard'
import { NoteCard } from '@/components/crm/timeline/ConversationTimeline'
import { userById } from '@/mocks/comms/lines'
import type { TimelineEvent } from '@/types/comms'

export interface EventVisibility { texts: boolean; calls: boolean; emails: boolean; appointments: boolean }
export const allVisible: EventVisibility = { texts: true, calls: true, emails: true, appointments: true }

interface MessageListProps {
  events: TimelineEvent[]
  contactName: string
  visibility?: EventVisibility
  showNotes?: boolean
  /** Ids of teammates whose handling is shown at full strength; null means everyone. */
  handledBy?: Set<string> | null
  onRetry?: (eventId: string) => void
}

export function MessageList({ events, contactName, visibility = allVisible, showNotes = false, handledBy = null, onRetry }: MessageListProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [away, setAway] = useState(false)
  const shown = useMemo(() => events.filter((e) => {
    if (e.kind === 'text') return visibility.texts
    if (e.kind === 'call' || e.kind === 'voicemail') return visibility.calls
    if (e.kind === 'email') return visibility.emails
    if (e.kind === 'appointment') return visibility.appointments
    return showNotes
  }).sort((a, b) => a.at - b.at), [events, visibility, showNotes])

  const toBottom = (smooth = false) => ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
  useEffect(() => { toBottom() }, [shown.length, contactName])

  const faded = (e: TimelineEvent) => !!handledBy && !!e.byId && !handledBy.has(e.byId)
  let last = ''
  return (
    <div className="relative min-h-0 flex-1">
      <div ref={ref} role="log" aria-label={`Conversation with ${contactName}`} aria-live="polite" onScroll={(e) => { const el = e.currentTarget; setAway(el.scrollHeight - el.scrollTop - el.clientHeight > 120) }} className="h-full overflow-y-auto px-4 py-2">
        {shown.length === 0 && <p className="py-10 text-center text-xs text-muted">No messages to show.</p>}
        {shown.map((e) => {
          const day = format(e.at, 'yyyy-MM-dd')
          const sep = day !== last ? <DateSeparator key={`s${day}`} at={e.at} /> : null
          last = day
          const f = faded(e)
          const node = e.kind === 'text' ? <MessageBubble event={e} contactName={contactName} faded={f} onRetry={onRetry ? () => onRetry(e.id) : undefined} />
            : e.kind === 'call' ? <CallEventCard event={e} faded={f} />
              : e.kind === 'voicemail' ? <VoicemailCard event={e} faded={f} />
                : e.kind === 'email' ? <EmailCard event={e} faded={f} />
                  : e.kind === 'appointment' ? <AppointmentEventCard event={e} />
                    : <NoteCard text={e.body} at={e.at} author={userById(e.byId)?.name ?? 'Team'} />
          return <div key={e.id}>{sep}{node}</div>
        })}
      </div>
      {away && <button type="button" onClick={() => toBottom(true)} className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-brand-strong px-3 py-1 text-[11px] text-white shadow-lg"><ArrowDown className="size-3" aria-hidden />Jump to latest</button>}
    </div>
  )
}
