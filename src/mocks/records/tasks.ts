import { DEMO_NOW } from '@/mocks/now'
import { mulberry32 } from '@/mocks/management/generator'
import type { RepeatUnit, TaskRecord, TaskType } from '@/types/records'

const H = 3_600_000
const D = 24 * H
const now = DEMO_NOW.getTime()
const ASSIGNEES = ['alex', 'alex', 'jordan', 'priya', 'marcus', 'elena', 'riley']
const TITLES: [string, TaskType][] = [
  ['Call back about the offer', 'call'], ['Text the seller the comps', 'text'], ['Email the signed contract', 'email'], ['Confirm walkthrough time', 'appointment'],
  ['Follow up on payoff statement', 'task'], ['Check in with seller', 'call'], ['Send title company the contract', 'email'], ['Request photos from the seller', 'text'],
]

export function seedTasks(): TaskRecord[] {
  const rng = mulberry32(5150)
  const out: TaskRecord[] = []
  const base = (i: number, p: Partial<TaskRecord>): TaskRecord => ({
    id: `tk${i}`, title: '', bold: false, italic: false, underline: false, leadId: `ld_${String(1 + Math.floor(rng() * 140)).padStart(4, '0')}`, type: 'task', dueAt: null,
    assigneeId: ASSIGNEES[Math.floor(rng() * ASSIGNEES.length)], done: false, doneAt: null, sync: false, repeat: null, priority: 'normal', source: 'user', notes: '', reminderMin: null, ...p,
  })
  let n = 0
  for (let i = 0; i < 30; i++) { // overdue
    const [title, type] = TITLES[i % TITLES.length]
    const dueAt = now - (0.2 + rng() * 50) * D
    const auto = i % 3 === 0
    out.push(base(++n, auto ? { title: `Missed Call (originally due ${new Date(dueAt).toISOString().slice(0, 10)})`, type: 'automation', source: 'automation', dueAt, leadId: null } : { title, type, dueAt, priority: i % 7 === 0 ? 'high' : 'normal' }))
  }
  for (let i = 0; i < 5; i++) { const [title, type] = TITLES[i]; out.push(base(++n, { title, type, dueAt: now + (i - 1) * 2 * H + 3 * H, reminderMin: i === 0 ? 60 : null })) } // today
  for (let i = 0; i < 14; i++) { const [title, type] = TITLES[(i + 2) % TITLES.length]; out.push(base(++n, { title, type, dueAt: now + (1 + rng() * 12) * D, sync: i % 4 === 0 })) } // upcoming
  const rec: [number, RepeatUnit][] = [[1, 'week'], [1, 'day'], [2, 'week'], [1, 'month']]
  rec.forEach(([every, unit], i) => out.push(base(++n, { title: `Weekly pipeline review ${i + 1}`, type: 'task', dueAt: now + (i + 1) * D, repeat: { every, unit }, leadId: null })))
  for (let i = 0; i < 4; i++) out.push(base(++n, { title: `Someday: ${TITLES[i][0]}`, type: 'task', dueAt: null })) // no due date
  for (let i = 0; i < 8; i++) out.push(base(++n, { title: TITLES[i][0], type: TITLES[i][1], dueAt: now - (i + 1) * D, done: true, doneAt: now - i * D }))
  return out
}
