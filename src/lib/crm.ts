import { format } from 'date-fns'
import { demoNow } from '@/mocks/now'
import { personById } from '@/mocks/management/people'
import { formatAge } from '@/lib/format'
import type { Lead, Task } from '@/types/crm'

export const leadAddress = (l: Lead) => {
  const p = l.properties[0]
  return p?.address ? p.address : null
}
export const leadFullAddress = (l: Lead) => {
  const p = l.properties[0]
  return p?.address ? `${p.address}, ${p.city}, ${p.state} ${p.zip}` : 'No address yet'
}
export const leadPhone = (l: Lead) => l.contacts.find((c) => c.primary)?.phone ?? l.contacts[0]?.phone ?? ''
export const firstName = (l: Lead) => (l.name.split(' ')[0] || l.name)
export const initialsOf = (name: string) => name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() || '?'

export const openTasks = (l: Lead) => l.tasks.filter((t) => !t.done).sort((a, b) => a.dueAt - b.dueAt)
export const nextTask = (l: Lead): Task | null => openTasks(l)[0] ?? null

/** "22h overdue" / "due in 11d". */
export function taskDueText(t: Task): { text: string; overdue: boolean } {
  const diff = t.dueAt - demoNow()
  return diff < 0 ? { text: `${formatAge(-diff)} overdue`, overdue: true } : { text: `due in ${formatAge(diff)}`, overdue: false }
}

export const ordinal = (d: number) => `${d}${['th', 'st', 'nd', 'rd'][(d % 100 > 10 && d % 100 < 14) || d % 10 > 3 ? 0 : d % 10]}`
export const scheduledClose = (ts: number) => `${format(ts, 'MMM')} ${ordinal(new Date(ts).getDate())}`
export const shortName = (id: string | null) => {
  const p = personById(id)
  if (!p) return ''
  const [f, l] = p.name.split(' ')
  return `${f} ${l?.[0] ?? ''}.`
}
export const inStage = (l: Lead) => formatAge(demoNow() - l.stageEnteredAt)
export const inPipeline = (l: Lead) => formatAge(demoNow() - l.createdAt)
export const lastTouch = (l: Lead) => (l.lastContactAt ? `${formatAge(demoNow() - l.lastContactAt)} ago` : 'never')

export const tempRank = (t: Lead['temperature']) => (t === 'hot' ? 0 : t === 'warm' ? 1 : t === 'cold' ? 3 : 2)
