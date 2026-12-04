import { addDays, endOfDay, format, setHours, startOfDay } from 'date-fns'
import { formatAge } from '@/lib/format'
import { DEMO_NOW } from '@/mocks/now'
import type { CalendarEvent } from '@/components/calendar/useCalendarRange'
import type { TaskRecord } from '@/types/records'

export const CURRENT_TASK_USER = 'alex'
const now = () => DEMO_NOW.getTime()

export type DueOption = 'today' | 'tomorrow' | 'd3' | 'week' | 'none' | 'custom'
export const dueOptions: { value: DueOption; label: string }[] = [
  { value: 'today', label: 'Today 5 PM' }, { value: 'tomorrow', label: 'Tomorrow 9 AM' }, { value: 'd3', label: 'In 3 days' }, { value: 'week', label: 'In a week' }, { value: 'none', label: 'No due date' }, { value: 'custom', label: 'Pick a date…' },
]
export function dueFromOption(o: DueOption, custom: string): number | null {
  const d = DEMO_NOW
  switch (o) {
    case 'today': return setHours(startOfDay(d), 17).getTime()
    case 'tomorrow': return setHours(startOfDay(addDays(d, 1)), 9).getTime()
    case 'd3': return setHours(startOfDay(addDays(d, 3)), 9).getTime()
    case 'week': return setHours(startOfDay(addDays(d, 7)), 9).getTime()
    case 'custom': return custom ? new Date(custom).getTime() : null
    default: return null
  }
}

export type TaskBucket = 'overdue' | 'today' | 'upcoming' | 'none' | 'done'
export function bucketOf(t: TaskRecord): TaskBucket {
  if (t.done) return 'done'
  if (t.dueAt == null) return 'none'
  if (t.dueAt < now()) return 'overdue'
  return t.dueAt <= endOfDay(DEMO_NOW).getTime() ? 'today' : 'upcoming'
}

export function dueChip(t: TaskRecord): { text: string; tone: 'danger' | 'amber' | 'muted' } {
  if (t.dueAt == null) return { text: 'No due date', tone: 'muted' }
  const diff = t.dueAt - now()
  if (diff < 0) return { text: `${formatAge(-diff)} overdue`, tone: 'danger' }
  if (diff < 4 * 3_600_000) return { text: `Due in ${formatAge(diff)}`, tone: 'amber' }
  return { text: format(t.dueAt, 'MMM d, h:mm a'), tone: 'muted' }
}

export const taskCounts = (tasks: TaskRecord[]) => {
  const c = { overdue: 0, today: 0, upcoming: 0 }
  for (const t of tasks) { const b = bucketOf(t); if (b === 'overdue' || b === 'today' || b === 'upcoming') c[b]++ }
  return c
}

export const taskEvent = (t: TaskRecord): CalendarEvent => ({
  id: t.id, title: t.title, start: t.dueAt ?? now(), end: (t.dueAt ?? now()) + 1_800_000, tone: bucketOf(t) === 'overdue' ? 'overdue' : 'task', icon: t.type, done: t.done, meta: t.reminderMin != null ? 'reminder' : undefined,
})
