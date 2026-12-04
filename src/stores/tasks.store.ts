import { addDays, addMonths, addWeeks } from 'date-fns'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { demoNow } from '@/mocks/now'
import { seedAlerts, seedAppointments, seedTasks } from '@/mocks/records'
import type { AlertRecord, AppointmentRecord, RepeatUnit, TaskRecord } from '@/types/records'

const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 8)}`
export const nextOccurrence = (due: number, every: number, unit: RepeatUnit) => (unit === 'day' ? addDays(due, every) : unit === 'week' ? addWeeks(due, every) : addMonths(due, every)).getTime()

interface TasksState {
  tasks: TaskRecord[]
  alerts: AlertRecord[]
  appointments: AppointmentRecord[]
  mutedAlertTypes: string[]
  addTask: (t: Partial<TaskRecord> & Pick<TaskRecord, 'title' | 'assigneeId'>) => string
  updateTask: (id: string, p: Partial<TaskRecord>) => void
  deleteTask: (id: string) => void
  /** Completes a task; a recurring one spawns its next occurrence. Returns ids needed for Undo. */
  completeTask: (id: string) => { spawned: string | null }
  reopenTask: (id: string, spawned?: string | null) => void
  snooze: (id: string, ms: number) => void
  markAlert: (id: string) => void
  clearAlert: (id: string) => void
  markAllAlerts: () => void
  toggleMuteType: (type: string) => boolean
  addAppointment: (a: Omit<AppointmentRecord, 'id' | 'cancelled'>) => void
  cancelAppointment: (id: string) => void
}

const appts = seedAppointments()

export const useTasksStore = create<TasksState>()(
  persist(
    (set, get) => ({
      tasks: seedTasks(), alerts: seedAlerts(appts), appointments: appts, mutedAlertTypes: [],
      addTask: (t) => {
        const id = uid('tk')
        const task: TaskRecord = { id, bold: false, italic: false, underline: false, leadId: null, type: 'task', dueAt: null, done: false, doneAt: null, sync: false, repeat: null, priority: 'normal', source: 'user', notes: '', reminderMin: null, ...t }
        set((s) => ({ tasks: [task, ...s.tasks] }))
        return id
      },
      updateTask: (id, p) => set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...p } : t)) })),
      deleteTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),
      completeTask: (id) => {
        const t = get().tasks.find((x) => x.id === id)
        if (!t) return { spawned: null }
        let spawned: string | null = null
        const next: TaskRecord[] = []
        if (t.repeat && t.dueAt != null) {
          spawned = uid('tk')
          next.push({ ...t, id: spawned, done: false, doneAt: null, dueAt: nextOccurrence(t.dueAt, t.repeat.every, t.repeat.unit) })
        }
        set((s) => ({ tasks: [...next, ...s.tasks.map((x) => (x.id === id ? { ...x, done: true, doneAt: demoNow() } : x))] }))
        return { spawned }
      },
      reopenTask: (id, spawned) => set((s) => ({ tasks: s.tasks.filter((x) => x.id !== spawned).map((x) => (x.id === id ? { ...x, done: false, doneAt: null } : x)) })),
      snooze: (id, ms) => set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, dueAt: Math.max(t.dueAt ?? 0, demoNow()) + ms } : t)) })),
      markAlert: (id) => set((s) => ({ alerts: s.alerts.map((a) => (a.id === id ? { ...a, read: true } : a)) })),
      clearAlert: (id) => set((s) => ({ alerts: s.alerts.map((a) => (a.id === id ? { ...a, cleared: true, read: true } : a)) })),
      markAllAlerts: () => set((s) => ({ alerts: s.alerts.map((a) => ({ ...a, read: true })) })),
      toggleMuteType: (type) => {
        const muted = get().mutedAlertTypes.includes(type)
        set((s) => ({ mutedAlertTypes: muted ? s.mutedAlertTypes.filter((x) => x !== type) : [...s.mutedAlertTypes, type] }))
        return !muted
      },
      addAppointment: (a) => set((s) => ({ appointments: [...s.appointments, { ...a, id: uid('ap'), cancelled: false }] })),
      cancelAppointment: (id) => set((s) => ({ appointments: s.appointments.map((a) => (a.id === id ? { ...a, cancelled: true } : a)) })),
    }),
    { name: 'atlas.records.v1.tasks', version: 1 },
  ),
)
