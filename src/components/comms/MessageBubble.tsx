import { format } from 'date-fns'
import { Droplet } from 'lucide-react'
import { Avatar } from '@/components/crm/Avatar'
import { DeliveryMeta } from '@/components/comms/DeliveryMeta'
import { cn } from '@/lib/utils'
import type { TimelineEvent } from '@/types/comms'

type TextEvent = Extract<TimelineEvent, { kind: 'text' }>

interface MessageBubbleProps { event: TextEvent; contactName: string; faded?: boolean; onRetry?: () => void }

export function MessageBubble({ event, contactName, faded, onRetry }: MessageBubbleProps) {
  const out = event.direction === 'out'
  return (
    <div className={cn('flex py-1.5 transition-opacity', out ? 'justify-end' : 'justify-start', faded && 'opacity-45')}>
      {out ? (
        <div className="flex max-w-[75%] items-end gap-2">
          {event.auto && <span aria-label="Automated message" title="Automated (drip or bot)" className="mb-5 flex size-5 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-sky-300"><Droplet className="size-3" /></span>}
          <div>
            <div className="rounded-2xl rounded-br-md bg-blue-600 px-3 py-2 text-xs text-white"><p className="whitespace-pre-wrap">{event.body}</p></div>
            <DeliveryMeta to={contactName} at={event.at} status={event.status} auto={event.auto} scheduled={event.scheduled} onRetry={onRetry} />
          </div>
        </div>
      ) : (
        <div className="flex max-w-[75%] items-end gap-2">
          <Avatar name={contactName} size={24} />
          <div>
            <div className="rounded-2xl rounded-bl-md border border-line bg-surface px-3 py-2 text-xs"><p className="whitespace-pre-wrap">{event.body}</p></div>
            <p className="mt-1 text-[10px] text-muted">from {contactName} · {format(event.at, 'MMM d, h:mm a')}</p>
          </div>
        </div>
      )}
    </div>
  )
}
