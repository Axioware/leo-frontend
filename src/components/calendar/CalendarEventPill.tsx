import { Bell, Bot, Calendar, CheckSquare, Mail, MessageSquare, Phone } from 'lucide-react'
import { format } from 'date-fns'
import type { CalendarEvent } from '@/components/calendar/useCalendarRange'
import { cn } from '@/lib/utils'

export const toneCls: Record<CalendarEvent['tone'], string> = {
  user: 'bg-blue-500/20 text-blue-200 border-blue-500/40', bot: 'bg-violet-500/20 text-violet-200 border-violet-500/40', task: 'bg-ink/10 text-ink border-line',
  calendar: 'bg-teal-500/15 text-teal-200 border-teal-500/40 border-dashed', block: 'bg-ink/10 text-muted border-line border-dashed', overdue: 'bg-danger/15 text-red-300 border-danger/40',
}
const icons = { task: CheckSquare, call: Phone, text: MessageSquare, email: Mail, appointment: Calendar, automation: Bot } as const

export function CalendarEventPill({ event, onOpen, compact = true }: { event: CalendarEvent; onOpen: (e: CalendarEvent) => void; compact?: boolean }) {
  const Icon = icons[event.icon ?? 'task']
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); onOpen(event) }} title={event.title} className={cn('flex w-full items-center gap-1 rounded border px-1.5 py-0.5 text-left text-[10.5px] focus-visible:outline-1 focus-visible:outline-brand', toneCls[event.tone], event.done && 'line-through opacity-60')}>
      <Icon className="size-3 shrink-0" aria-hidden />
      {compact && <span className="shrink-0 tabular-nums opacity-80">{format(event.start, 'h a')}</span>}
      <span className="truncate">{event.title}</span>{event.meta === 'reminder' && <Bell className="ml-auto size-3 shrink-0" aria-label="Has a reminder" />}
    </button>
  )
}
