import { startOfWeek } from 'date-fns'
import { DEMO_NOW } from '@/mocks/now'
import type { AlertRecord, AppointmentRecord } from '@/types/records'

const H = 3_600_000
const D = 24 * H
const now = DEMO_NOW.getTime()
const week = startOfWeek(DEMO_NOW).getTime()
const at = (day: number, hour: number) => week + day * D + hour * H

const a = (id: string, title: string, day: number, hour: number, len: number, source: AppointmentRecord['source'], kind: string, lead: string | null, reminderMin: number | null = null): AppointmentRecord =>
  ({ id, title, leadId: lead, start: at(day, hour), end: at(day, hour) + len * H, source, kind, location: source === 'calendar' ? 'Personal calendar' : 'Phone', notes: '', reminderMin, cancelled: false })

export const seedAppointments = (): AppointmentRecord[] => [
  a('ap1', 'Offer presentation: Amy Carino', 3, 14, 1, 'user', 'Offer presentation', 'ld_0008', 60), a('ap2', 'Property walkthrough', 4, 10, 1.5, 'user', 'Property walkthrough', 'ld_0010'),
  a('ap3', 'Phone call: Rose Almodovar', 3, 15, 0.5, 'bot', 'Phone call', 'ld_0009', 15), a('ap4', 'Bot-booked callback', 5, 11, 0.5, 'bot', 'Phone call', 'ld_0011'),
  a('ap5', 'Dentist (personal)', 3, 9, 1, 'calendar', 'Personal', null), a('ap6', 'Team lunch', 4, 12, 1, 'calendar', 'Personal', null), a('ap7', 'Blocked: deep work', 2, 13, 3, 'block', 'Blocked', null),
  a('ap8', 'Offer presentation: Braham Singh', 7, 11, 1, 'user', 'Offer presentation', 'ld_0011'), a('ap9', 'Phone call: Casey Whitlock', 8, 16, 0.5, 'bot', 'Phone call', 'ld_0014'),
  a('ap10', 'Property walkthrough', 9, 9, 1, 'user', 'Property walkthrough', 'ld_0013'), a('ap11', 'Kids pickup', 10, 15, 1, 'calendar', 'Personal', null),
]

export function seedAlerts(appts: AppointmentRecord[]): AlertRecord[] {
  const base: AlertRecord[] = [
    { id: 'al1', kind: 'system', type: 'deals-moved', title: '4 deals moved to you', subtitle: 'Reassigned from Hunter Petersen', at: now - 1 * H, read: false, cleared: false },
    { id: 'al2', kind: 'task', type: 'missed-call', title: 'Missed Call (originally due 2026-11-11)', subtitle: 'Task for Pat Willow', at: now - 5 * H, read: true, cleared: false },
    { id: 'al3', kind: 'task', type: 'task-due', title: 'Call back about the offer', subtitle: 'Task for Jamie Rivera at 318 Test Lane', at: now - 9 * H, read: true, cleared: false },
    { id: 'al4', kind: 'system', type: 'contract-signed', title: 'Contract signed', subtitle: '601 Maple Court · Assignment of Contract', at: now - 1.2 * D, read: true, cleared: false },
    { id: 'al5', kind: 'system', type: 'lead-assigned', title: 'New lead assigned to you', subtitle: 'Amy Carino · 100 Example Lane', at: now - 1.5 * D, read: true, cleared: false },
    { id: 'al6', kind: 'task', type: 'task-due', title: 'Confirm walkthrough time', subtitle: 'Task for Norbert Pickett at 7 Placeholder Way', at: now - 2 * D, read: true, cleared: false },
    { id: 'al7', kind: 'system', type: 'deals-moved', title: '2 deals moved to you', subtitle: 'Reassigned from Dana Ruiz', at: now - 3 * D, read: true, cleared: false },
    { id: 'al8', kind: 'task', type: 'missed-call', title: 'Missed Call (originally due 2026-11-20)', subtitle: 'Task for Robin Hale', at: now - 4 * D, read: true, cleared: false },
    { id: 'al9', kind: 'system', type: 'buyer-reply', title: 'Buyer replied to your blast', subtitle: 'Avery Stone · 318 Test Lane', at: now - 5 * D, read: true, cleared: false },
    { id: 'al10', kind: 'system', type: 'contract-signed', title: 'Contract signed', subtitle: '310 Orchard Drive · Invoice', at: now - 6 * D, read: true, cleared: false },
    { id: 'al11', kind: 'task', type: 'task-due', title: 'Send title company the contract', subtitle: 'Task for Brandon Hughes', at: now - 7 * D, read: true, cleared: false },
    { id: 'al12', kind: 'system', type: 'lead-assigned', title: 'New lead assigned to you', subtitle: 'Sky Navarro', at: now - 9 * D, read: true, cleared: false },
  ]
  // Reminders that came due before the demo "now" become alerts.
  const reminders = appts.filter((x) => x.reminderMin != null && x.start - (x.reminderMin ?? 0) * 60_000 <= now && x.start > now - D)
    .map((x): AlertRecord => ({ id: `rem_${x.id}`, kind: 'task', type: 'reminder', title: `Reminder: ${x.title}`, subtitle: 'Appointment reminder', at: x.start - (x.reminderMin ?? 0) * 60_000, read: true, cleared: false }))
  return [...reminders, ...base]
}
