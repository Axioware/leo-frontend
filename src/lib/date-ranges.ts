import {
  addDays, addWeeks, endOfDay, endOfMonth, endOfQuarter, endOfWeek, endOfYear, format, getYear, startOfDay, startOfMonth,
  startOfQuarter, startOfWeek, startOfYear, subDays, subMonths, subQuarters, subWeeks, subYears, differenceInCalendarDays,
  isSameDay, isSameMonth,
} from 'date-fns'
import { DEMO_NOW } from '@/mocks/now'

export type RangePreset =
  | 'today' | 'yesterday' | 'this-week' | 'last-week' | 'last-4-weeks' | 'last-6-weeks' | 'this-month' | 'last-month'
  | 'last-30' | 'last-60' | 'last-90' | 'this-quarter' | 'last-quarter' | 'q1' | 'q2' | 'q3' | 'q4' | 'this-year'
  | 'last-year' | 'wtd' | 'mtd' | 'custom'

export interface DateRange {
  start: Date
  end: Date
}

/** Serializable selection: a preset plus optional custom bounds (ms). */
export interface RangeValue {
  preset: RangePreset
  from?: number
  to?: number
}

const WEEK = { weekStartsOn: 0 } as const

export const standardPresets: { value: RangePreset; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'this-week', label: 'This week' },
  { value: 'last-week', label: 'Last week' },
  { value: 'last-4-weeks', label: 'Last 4 weeks' },
  { value: 'last-6-weeks', label: 'Last 6 weeks' },
  { value: 'this-month', label: 'This month' },
  { value: 'last-month', label: 'Last month' },
  { value: 'last-30', label: 'Last 30 days' },
  { value: 'last-60', label: 'Last 60 days' },
  { value: 'last-90', label: 'Last 90 days' },
  { value: 'this-quarter', label: 'This quarter' },
  { value: 'last-quarter', label: 'Last quarter' },
  { value: 'q1', label: 'Q1' },
  { value: 'q2', label: 'Q2' },
  { value: 'q3', label: 'Q3' },
  { value: 'q4', label: 'Q4' },
  { value: 'this-year', label: 'This year' },
  { value: 'last-year', label: 'Last year' },
  { value: 'custom', label: 'Custom range' },
]

export const activityPresets: { value: RangePreset; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'wtd', label: 'Week to date' },
  { value: 'last-week', label: 'Last week' },
  { value: 'mtd', label: 'Month to date' },
  { value: 'last-month', label: 'Last month' },
  { value: 'last-60', label: 'Last 60 days' },
  { value: 'last-90', label: 'Last 90 days' },
  { value: 'custom', label: 'Custom range' },
]

export function resolveRange(preset: RangePreset, now: Date = DEMO_NOW, custom?: { from?: number; to?: number }): DateRange {
  const today = startOfDay(now)
  const weeks = (n: number): DateRange => ({ start: subWeeks(startOfWeek(now, WEEK), n - 1), end: endOfWeek(now, WEEK) })
  const quarter = (q: number): DateRange => {
    const s = new Date(getYear(now), (q - 1) * 3, 1)
    return { start: startOfDay(s), end: endOfQuarter(s) }
  }
  const lastDays = (n: number): DateRange => ({ start: subDays(today, n - 1), end: endOfDay(now) })

  switch (preset) {
    case 'today': return { start: today, end: endOfDay(now) }
    case 'yesterday': return { start: subDays(today, 1), end: endOfDay(subDays(now, 1)) }
    case 'this-week': return { start: startOfWeek(now, WEEK), end: endOfWeek(now, WEEK) }
    case 'wtd': return { start: startOfWeek(now, WEEK), end: endOfDay(now) }
    case 'last-week': return { start: startOfWeek(subWeeks(now, 1), WEEK), end: endOfWeek(subWeeks(now, 1), WEEK) }
    case 'last-4-weeks': return weeks(4)
    case 'last-6-weeks': return weeks(6)
    case 'this-month': return { start: startOfMonth(now), end: endOfMonth(now) }
    case 'mtd': return { start: startOfMonth(now), end: endOfDay(now) }
    case 'last-month': return { start: startOfMonth(subMonths(now, 1)), end: endOfMonth(subMonths(now, 1)) }
    case 'last-30': return lastDays(30)
    case 'last-60': return lastDays(60)
    case 'last-90': return lastDays(90)
    case 'this-quarter': return { start: startOfQuarter(now), end: endOfQuarter(now) }
    case 'last-quarter': return { start: startOfQuarter(subQuarters(now, 1)), end: endOfQuarter(subQuarters(now, 1)) }
    case 'q1': return quarter(1)
    case 'q2': return quarter(2)
    case 'q3': return quarter(3)
    case 'q4': return quarter(4)
    case 'this-year': return { start: startOfYear(now), end: endOfYear(now) }
    case 'last-year': return { start: startOfYear(subYears(now, 1)), end: endOfYear(subYears(now, 1)) }
    case 'custom': {
      const from = custom?.from ? new Date(custom.from) : subDays(today, 6)
      const to = custom?.to ? new Date(custom.to) : today
      return { start: startOfDay(from), end: endOfDay(to) }
    }
  }
}

export const resolveRangeValue = (v: RangeValue, now: Date = DEMO_NOW): DateRange => resolveRange(v.preset, now, v)

export function formatRangeLabel(range: DateRange): string {
  if (isSameDay(range.start, range.end)) return format(range.start, 'MMM d')
  return `${format(range.start, 'MMM d')} - ${format(range.end, 'MMM d')}`
}

/** True when the range is exactly the current calendar month (or any single calendar month). */
export const isCurrentMonth = (range: DateRange, now: Date = DEMO_NOW) =>
  isSameMonth(range.start, now) && range.start.getDate() === 1 && isSameMonth(range.end, now) && isSameDay(range.end, endOfMonth(now))

export const isFullMonth = (range: DateRange) =>
  range.start.getDate() === 1 && isSameMonth(range.start, range.end) && isSameDay(range.end, endOfMonth(range.start))

export const rangeDays = (range: DateRange) => differenceInCalendarDays(range.end, range.start) + 1

/** Months-worth of target for a range: a full calendar month = 1, otherwise days / 30. */
export const targetScale = (range: DateRange) => (isFullMonth(range) ? 1 : rangeDays(range) / 30)

export function elapsedDays(range: DateRange, now: Date = DEMO_NOW) {
  const total = rangeDays(range)
  const elapsed = Math.min(total, Math.max(0, differenceInCalendarDays(now, range.start) + 1))
  return { elapsed, total }
}

export const rangeKey = (r: DateRange) => `${r.start.getTime()}-${r.end.getTime()}`
export { addDays, addWeeks }
