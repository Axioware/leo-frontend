import { CalendarEventPill } from '@/components/calendar/CalendarEventPill'
import type { CalendarEvent } from '@/components/calendar/useCalendarRange'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

export function DayOverflowPopover({ events, count, onOpen }: { events: CalendarEvent[]; count: number; onOpen: (e: CalendarEvent) => void }) {
  return (
    <Popover>
      <PopoverTrigger className="px-1 text-[10px] text-brand hover:underline" aria-label={`${count} more events`}>+{count} more</PopoverTrigger>
      <PopoverContent align="start" className="w-64 gap-1 border border-line bg-surface p-2">{events.map((e) => <CalendarEventPill key={e.id} event={e} onOpen={onOpen} />)}</PopoverContent>
    </Popover>
  )
}
