import { useMemo, useState } from 'react'
import { addDays, addMonths, addWeeks, eachDayOfInterval, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from 'date-fns'
import { DEMO_NOW } from '@/mocks/now'

export type CalendarView = 'list' | 'week' | 'month'
const W = { weekStartsOn: 0 } as const

/** Anchor-based navigation over a week or month (Sunday start). */
export function useCalendarRange(initial: CalendarView = 'week') {
  const [view, setView] = useState<CalendarView>(initial)
  const [anchor, setAnchor] = useState<Date>(DEMO_NOW)
  return useMemo(() => {
    const weekStart = startOfWeek(anchor, W)
    const days = view === 'month'
      ? eachDayOfInterval({ start: startOfWeek(startOfMonth(anchor), W), end: endOfWeek(endOfMonth(anchor), W) })
      : eachDayOfInterval({ start: weekStart, end: endOfWeek(anchor, W) })
    const label = view === 'month' ? format(anchor, 'MMMM yyyy') : `Week of ${format(weekStart, 'MMM d')}`
    const step = (n: number) => setAnchor((a) => (view === 'month' ? addMonths(a, n) : addWeeks(a, n)))
    const isCurrent = view === 'month' ? format(anchor, 'yyyy-MM') === format(DEMO_NOW, 'yyyy-MM') : format(weekStart, 'yyyy-MM-dd') === format(startOfWeek(DEMO_NOW, W), 'yyyy-MM-dd')
    return {
      view, setView, anchor, setAnchor, days, label, isCurrent, next: () => step(1), prev: () => step(-1), today: () => setAnchor(DEMO_NOW),
      rangeStart: days[0], rangeEnd: addDays(days[days.length - 1], 1),
    }
  }, [view, anchor])
}
export type CalendarRange = ReturnType<typeof useCalendarRange>

export interface CalendarEvent {
  id: string
  title: string
  start: number
  end: number
  tone: 'user' | 'bot' | 'task' | 'calendar' | 'block' | 'overdue'
  time?: string
  icon?: 'task' | 'call' | 'text' | 'email' | 'appointment' | 'automation'
  done?: boolean
  meta?: unknown
}
