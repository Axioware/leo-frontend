import { Calendar } from 'lucide-react'
import { format } from 'date-fns'
import type { TimelineEvent } from '@/types/comms'

export function AppointmentEventCard({ event }: { event: Extract<TimelineEvent, { kind: 'appointment' }> }) {
  return <div className="flex justify-center py-1"><span className="inline-flex items-center gap-1.5 rounded-full bg-ink/5 px-3 py-1 text-[11px] text-muted"><Calendar className="size-3" aria-hidden />Appointment set for {format(event.when, 'MMM d, h:mm a')}</span></div>
}
