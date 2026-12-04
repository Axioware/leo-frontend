import { tabScrollRef } from '@/lib/tabScroll'
import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { SimulatedBadge } from '@/components/comms/SimulatedBadge'
import { PageBand } from '@/components/page/PageBand'
import { PageBody } from '@/components/page/PageBody'
import { PageContainer } from '@/components/page/PageContainer'
import { AlertsList } from '@/components/tasks/AlertsList'
import { AppointmentsView } from '@/components/tasks/AppointmentsView'
import { TasksTab } from '@/components/tasks/TasksTab'
import { SegmentedControl } from '@/components/ui-shared/SegmentedControl'
import { CURRENT_TASK_USER, taskCounts } from '@/lib/tasks'
import { useTasksStore } from '@/stores/tasks.store'
import { cn } from '@/lib/utils'

type Tab = 'tasks' | 'alerts' | 'appointments'

export default function TasksPage() {
  const tasks = useTasksStore((s) => s.tasks)
  const alerts = useTasksStore((s) => s.alerts)
  const muted = useTasksStore((s) => s.mutedAlertTypes)
  const [tab, setTab] = useState<Tab>('tasks')
  const [scope, setScope] = useState<'mine' | 'team'>('mine')
  const [focus, setFocus] = useState(0)
  const unread = alerts.filter((a) => !a.read && !a.cleared && !muted.includes(a.type)).length
  const c = taskCounts(tasks.filter((t) => scope === 'team' || t.assigneeId === CURRENT_TASK_USER))

  const subtitle = tab === 'tasks'
    ? <span><b className="text-danger">{c.overdue} overdue</b> · {c.today} today · {c.upcoming} upcoming</span>
    : tab === 'alerts' ? `${unread} unread alert${unread === 1 ? '' : 's'}` : "What's booked on your calendar, soonest first"
  return (
    <PageContainer>
      <PageBand compact icon={CheckCircle2} title="Tasks" subtitle={subtitle} tabs={
          <div ref={tabScrollRef} role="tablist" aria-label="Tasks sections" className="flex gap-1">
            {(['tasks', 'alerts', 'appointments'] as const).map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn('inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium capitalize', tab === t ? 'bg-brand-strong text-white' : 'text-muted hover:text-ink')}>
                {t}{t === 'alerts' && unread > 0 && <span className="rounded-full bg-brand px-1.5 text-[10px] text-white">{unread}</span>}
              </button>
            ))}
          </div>
        } actions={<SimulatedBadge />} />
      <PageBody>
        <div className="flex flex-wrap items-center gap-3">
          <div className={tab === 'alerts' ? 'pointer-events-none opacity-40' : ''}><SegmentedControl<'mine' | 'team'> label="Whose tasks" value={scope} onChange={setScope} options={[{ value: 'mine', label: 'Mine' }, { value: 'team', label: 'Team' }]} /></div>
        </div>
        {tab === 'tasks' && <TasksTab scope={scope} composerFocus={focus} />}
        {tab === 'alerts' && <AlertsList />}
        {tab === 'appointments' && <AppointmentsView onNewTask={() => { setTab('tasks'); setFocus((f) => f + 1) }} />}
      </PageBody>
    </PageContainer>
  )
}
