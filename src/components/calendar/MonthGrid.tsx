import { useRef, type KeyboardEvent } from 'react'
import { format, isSameDay, isSameMonth } from 'date-fns'
import { CalendarEventPill } from '@/components/calendar/CalendarEventPill'
import { DayOverflowPopover } from '@/components/calendar/DayOverflowPopover'
import type { CalendarEvent } from '@/components/calendar/useCalendarRange'
import { DEMO_NOW } from '@/mocks/now'
import { cn } from '@/lib/utils'

const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

interface Props { days: Date[]; anchor: Date; events: CalendarEvent[]; onOpen: (e: CalendarEvent) => void; onDayClick?: (d: Date) => void }

export function MonthGrid({ days, anchor, events, onOpen, onDayClick }: Props) {
  const grid = useRef<HTMLDivElement>(null)
  const onKey = (e: KeyboardEvent<HTMLElement>, i: number) => {
    const delta = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key]
    if (delta) { e.preventDefault(); grid.current?.querySelectorAll<HTMLElement>('[data-day]')[i + delta]?.focus() }
    if (e.key === 'Enter') onDayClick?.(days[i])
  }
  return (
    <div role="grid" aria-label={format(anchor, 'MMMM yyyy')} ref={grid} className="overflow-hidden rounded-xl border border-line bg-surface">
      <div role="row" className="grid grid-cols-7 border-b border-line">{names.map((n) => <div key={n} role="columnheader" className="text-thead p-2">{n}</div>)}</div>
      <div className="grid grid-cols-7">
        {days.map((d, i) => {
          const dayEvents = events.filter((e) => isSameDay(e.start, d)).sort((a, b) => a.start - b.start)
          const today = isSameDay(d, DEMO_NOW)
          return (
            <div key={d.toISOString()} role="gridcell" data-day tabIndex={i === 0 ? 0 : -1} onKeyDown={(e) => onKey(e, i)} onClick={() => onDayClick?.(d)} aria-label={format(d, 'EEEE, MMMM d')}
              className={cn('min-h-[104px] cursor-pointer space-y-1 border-r border-b border-line p-1.5 outline-none focus-visible:ring-1 focus-visible:ring-brand', !isSameMonth(d, anchor) && 'opacity-40', today && 'bg-brand/5')}>
              <span className={cn('inline-flex size-5 items-center justify-center rounded-full text-[10.5px]', today && 'bg-brand-strong font-bold text-white')}>{format(d, 'd')}</span>
              {dayEvents.slice(0, 3).map((e) => <CalendarEventPill key={e.id} event={e} onOpen={onOpen} />)}
              {dayEvents.length > 3 && <DayOverflowPopover events={dayEvents.slice(3)} count={dayEvents.length - 3} onOpen={onOpen} />}
            </div>
          )
        })}
      </div>
    </div>
  )
}
