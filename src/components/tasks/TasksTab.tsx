import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { CalendarToolbar } from '@/components/calendar/CalendarToolbar'
import { MonthGrid } from '@/components/calendar/MonthGrid'
import { WeekGrid } from '@/components/calendar/WeekGrid'
import { useCalendarRange } from '@/components/calendar/useCalendarRange'
import { TableToolbar } from '@/components/data-table/TableToolbar'
import { TaskComposer } from '@/components/tasks/TaskComposer'
import { TaskDetailDialog } from '@/components/tasks/TaskDetailDialog'
import { TaskGroup } from '@/components/tasks/TaskGroup'
import { TaskRow } from '@/components/tasks/TaskRow'
import { Info } from 'lucide-react'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { bucketOf, CURRENT_TASK_USER, taskEvent } from '@/lib/tasks'
import { people } from '@/mocks/management/people'
import { useTasksStore } from '@/stores/tasks.store'
import { useUiStore } from '@/stores/ui.store'
import type { TaskRecord, TaskType } from '@/types/records'

const sel = 'h-9 rounded-lg border border-line bg-surface px-2.5 text-xs'
type View = 'list' | 'week' | 'month'

export function TasksTab({ scope, composerFocus }: { scope: 'mine' | 'team'; composerFocus: number }) {
  const tasks = useTasksStore((s) => s.tasks)
  const { completeTask, reopenTask, snooze } = useTasksStore.getState()
  const toast = useUiStore((s) => s.showToast)
  const small = useMediaQuery('(max-width: 767px)')
  const cal = useCalendarRange('list')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | 'open' | 'done'>('all')
  const [type, setType] = useState<TaskType | ''>('')
  const [who, setWho] = useState('')
  const [priority, setPriority] = useState('')
  const [detail, setDetail] = useState<TaskRecord | null>(null)
  const [preset, setPreset] = useState<string | undefined>()

  const shown = useMemo(() => tasks.filter((t) => (scope === 'team' || t.assigneeId === CURRENT_TASK_USER) && (!search || t.title.toLowerCase().includes(search.toLowerCase()))
    && (status === 'all' || (status === 'open' ? !t.done : t.done)) && (!type || t.type === type) && (!who || t.assigneeId === who) && (!priority || t.priority === priority)), [tasks, scope, search, status, type, who, priority])
  const by = (b: string) => shown.filter((t) => bucketOf(t) === b).sort((x, y) => (x.dueAt ?? 0) - (y.dueAt ?? 0))
  const complete = (t: TaskRecord) => {
    if (t.done) return reopenTask(t.id)
    const { spawned } = completeTask(t.id)
    toast(spawned ? 'Task done. The next one was scheduled.' : 'Task done', { label: 'Undo', onClick: () => reopenTask(t.id, spawned) })
  }
  const onSnooze = (t: TaskRecord, ms: number, text: string) => { snooze(t.id, ms); toast(`Snoozed ${text}`) }
  const row = (t: TaskRecord) => <TaskRow key={t.id} task={t} onComplete={complete} onOpen={setDetail} onSnooze={onSnooze} />
  const events = useMemo(() => shown.filter((t) => !t.done && t.dueAt != null).map(taskEvent), [shown])
  const effectiveView: View = small ? 'list' : cal.view

  return (
    <div className="space-y-4">
      <TaskComposer presetDue={preset} focusSignal={composerFocus} />
      <div className="flex flex-wrap items-center gap-3"><CalendarToolbar cal={cal} /></div>
      {effectiveView !== 'list' && <p className="flex items-center gap-1.5 text-[11px] text-muted"><Info className="size-3" aria-hidden />All times are in PT.</p>}
      <TableToolbar search={search} onSearch={setSearch} placeholder="Search tasks">
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className={sel}><option value="all">All</option><option value="open">Open</option><option value="done">Completed</option></select>
        <select aria-label="Type" value={type} onChange={(e) => setType(e.target.value as TaskType | '')} className={sel}><option value="">All types</option>{['call', 'text', 'email', 'appointment', 'automation', 'task'].map((t) => <option key={t} value={t}>{t}</option>)}</select>
        <select aria-label="Assignee" value={who} onChange={(e) => setWho(e.target.value)} className={sel}><option value="">Anyone</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        {/* [INFERRED] priority filter */}
        <select aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)} className={sel}><option value="">Any priority</option><option value="high">High</option><option value="normal">Normal</option><option value="low">Low</option></select>
      </TableToolbar>
      {effectiveView === 'list' && (
        <div className="space-y-3">
          <TaskGroup title="Overdue" danger count={by('overdue').length}>{by('overdue').map(row)}</TaskGroup>
          <TaskGroup title="Today" count={by('today').length}>{by('today').map(row)}</TaskGroup>
          <TaskGroup title="Upcoming" count={by('upcoming').length}>{by('upcoming').map(row)}</TaskGroup>
          <TaskGroup title="No due date" count={by('none').length}>{by('none').map(row)}</TaskGroup>
          <TaskGroup title="Completed" count={by('done').length} defaultOpen={false}>{by('done').map(row)}</TaskGroup>
          {shown.length === 0 && <p className="p-8 text-center text-xs text-muted">No tasks match.</p>}
        </div>
      )}
      {effectiveView === 'week' && <WeekGrid days={cal.days} events={events} onOpen={(e) => setDetail(tasks.find((t) => t.id === e.id) ?? null)} />}
      {effectiveView === 'month' && <MonthGrid days={cal.days} anchor={cal.anchor} events={events} onOpen={(e) => setDetail(tasks.find((t) => t.id === e.id) ?? null)} onDayClick={(d) => setPreset(format(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 9), "yyyy-MM-dd'T'HH:mm"))} />}
      <TaskDetailDialog task={detail} onClose={() => setDetail(null)} />
    </div>
  )
}
