import { format, isSameDay, startOfDay } from 'date-fns'
import { toneCls } from '@/components/calendar/CalendarEventPill'
import type { CalendarEvent } from '@/components/calendar/useCalendarRange'
import { DEMO_NOW } from '@/mocks/now'
import { cn } from '@/lib/utils'

const HOUR = 44
const FIRST = 6
const LAST = 21

/** Assigns side-by-side lanes to overlapping events within a day. */
function layout(events: CalendarEvent[]) {
  const sorted = [...events].sort((a, b) => a.start - b.start)
  const lanes: number[] = []
  const out = sorted.map((e) => {
    let lane = lanes.findIndex((end) => end <= e.start)
    if (lane === -1) lane = lanes.length
    lanes[lane] = Math.max(e.end, e.start + 3_600_000)
    return { e, lane }
  })
  return { out, count: Math.max(1, lanes.length) }
}

interface Props { days: Date[]; events: CalendarEvent[]; onOpen: (e: CalendarEvent) => void }

export function WeekGrid({ days, events, onOpen }: Props) {
  const hours = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i)
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="grid grid-cols-[48px_repeat(7,1fr)] border-b border-line">
        <div />{days.map((d) => { const today = isSameDay(d, DEMO_NOW); return <div key={d.toISOString()} className={cn('p-2 text-center text-[11px]', today && 'bg-brand/5')}><div className="text-thead">{format(d, 'EEE')}</div><span className={cn('mt-0.5 inline-flex size-6 items-center justify-center rounded-full text-xs', today && 'bg-brand-strong font-bold text-white')}>{format(d, 'd')}</span></div> })}
      </div>
      <div className="max-h-[560px] overflow-y-auto">
        <div className="relative grid grid-cols-[48px_repeat(7,1fr)]" style={{ height: hours.length * HOUR }}>
          <div>{hours.map((h) => <div key={h} className="pr-1 text-right text-[10px] text-muted-2" style={{ height: HOUR }}>{format(new Date(2026, 0, 1, h), 'h a')}</div>)}</div>
          {days.map((d) => {
            const dayEvents = events.filter((e) => isSameDay(e.start, d))
            const { out, count } = layout(dayEvents)
            return (
              <div key={d.toISOString()} role="group" aria-label={format(d, 'EEEE, MMMM d')} className={cn('relative border-l border-line', isSameDay(d, DEMO_NOW) && 'bg-brand/5')}>
                {hours.map((h) => <div key={h} className="border-b border-line/50" style={{ height: HOUR }} />)}
                {out.map(({ e, lane }) => {
                  const top = ((e.start - startOfDay(d).getTime()) / 3_600_000 - FIRST) * HOUR
                  const height = Math.max(22, ((e.end - e.start) / 3_600_000) * HOUR)
                  if (top + height < 0 || top > hours.length * HOUR) return null
                  return (
                    <button key={e.id} type="button" onClick={() => onOpen(e)} title={e.title} className={cn('absolute overflow-hidden rounded border px-1 py-0.5 text-left text-[10px] leading-tight', toneCls[e.tone], e.tone === 'overdue' && 'bg-[repeating-linear-gradient(45deg,transparent,transparent_4px,rgba(220,38,38,0.12)_4px,rgba(220,38,38,0.12)_8px)]')}
                      style={{ top: Math.max(0, top), height, left: `${(lane / count) * 100}%`, width: `${100 / count - 2}%` }}>
                      <span className="block truncate font-medium">{e.title}</span><span className="opacity-70">{format(e.start, 'h:mm a')}</span>
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
