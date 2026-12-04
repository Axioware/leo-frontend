import { useState } from 'react'
import { format } from 'date-fns'
import { Circle, CheckCircle2 } from 'lucide-react'
import { Avatar } from '@/components/crm/Avatar'
import { MiniEditor } from '@/components/crm/MiniEditor'
import { TaskDialog, reminderOptions, toLocalInput } from '@/components/crm/TaskDialog'
import { Card } from '@/components/ui-shared/Card'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { openTasks, taskDueText } from '@/lib/crm'
import { acqReps, dispoReps, personName } from '@/mocks/management/people'
import { taskTemplates } from '@/mocks/crm/templates'
import { demoNow } from '@/mocks/now'
import { useCrmStore } from '@/stores/crm.store'
import { cn } from '@/lib/utils'
import type { Lead } from '@/types/crm'

const people = [...acqReps, ...dispoReps]

export function LeadTasks({ lead }: { lead: Lead }) {
  const { addTask, completeTask, reopenTask } = useCrmStore.getState()
  const [text, setText] = useState('')
  const [when, setWhen] = useState(toLocalInput(demoNow() + 86_400_000))
  const [reminder, setReminder] = useState('At the scheduled time')
  const [who, setWho] = useState('alex')
  const [sync, setSync] = useState(false)
  const [repeat, setRepeat] = useState<string | null>(null)
  const [showDone, setShowDone] = useState(false)
  const [dlg, setDlg] = useState<string | null>(null)
  const [leaving, setLeaving] = useState<string | null>(null)
  const open = openTasks(lead)
  const done = lead.tasks.filter((t) => t.done)
  const first = lead.name.split(' ')[0]
  const complete = (id: string) => { setLeaving(id); window.setTimeout(() => { completeTask(lead.id, id); setLeaving(null) }, 250) }
  const row = (t: (typeof lead.tasks)[number]) => {
    const due = taskDueText(t)
    return (
      <li key={t.id} className="flex items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2 text-xs">
        <button type="button" aria-label={t.done ? 'Reopen task' : 'Complete task'} onClick={() => (t.done ? reopenTask(lead.id, t.id) : complete(t.id))} className="text-muted hover:text-success">{t.done || leaving === t.id ? <CheckCircle2 className="size-4 text-success" /> : <Circle className="size-4" />}</button>
        <button type="button" onClick={() => setDlg(t.id)} className={cn('flex-1 text-left hover:underline', (t.done || leaving === t.id) && 'text-muted line-through')}>{t.text}</button>
        <span className={due.overdue && !t.done ? 'text-danger' : 'text-muted'}>{t.done ? `done ${format(t.doneAt ?? 0, 'MMM d')}` : due.overdue ? due.text : format(t.dueAt, 'MMM d, h:mm a')}</span>
        <Avatar id={t.assigneeId} size={20} /><span className="sr-only">{personName(t.assigneeId)}</span>
      </li>
    )
  }
  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <MiniEditor value={text} onChange={setText} placeholder="e.g. Follow up on the offer" />
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="space-y-1"><span className="text-eyebrow">When</span><input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="h-9 w-full rounded-lg border border-line bg-paper px-2 text-xs" /></label>
          <label className="space-y-1"><span className="text-eyebrow">Remind me</span><select value={reminder} onChange={(e) => setReminder(e.target.value)} className="h-9 w-full rounded-lg border border-line bg-paper px-2 text-xs">{reminderOptions.map((r) => <option key={r}>{r}</option>)}</select></label>
          <label className="space-y-1"><span className="text-eyebrow">For</span><select value={who} onChange={(e) => setWho(e.target.value)} className="h-9 w-full rounded-lg border border-line bg-paper px-2 text-xs">{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="flex items-center gap-2"><input type="checkbox" checked={sync} onChange={(e) => setSync(e.target.checked)} className="accent-[var(--brand-strong)]" />Sync to my calendar</label>
          <Popover><PopoverTrigger className="flex items-center gap-2"><input type="checkbox" readOnly checked={!!repeat} aria-label="Repeat" className="pointer-events-none accent-[var(--brand-strong)]" />Repeat{repeat && `: ${repeat}`}</PopoverTrigger>
            <PopoverContent align="start" className="w-44 gap-0 border border-line bg-surface p-1">{[null, 'Daily', 'Weekly', 'Monthly'].map((r) => <button key={r ?? 'none'} type="button" onClick={() => setRepeat(r)} className="rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5">{r ?? 'Does not repeat'}</button>)}</PopoverContent></Popover>
          <Popover><PopoverTrigger className="ml-auto h-8 rounded-md border border-line px-2 text-xs">Templates</PopoverTrigger><PopoverContent align="end" className="w-60 gap-0 border border-line bg-surface p-1">{taskTemplates.map((t) => <button key={t} type="button" onClick={() => setText(t.replace('{first_name}', first))} className="rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5">{t}</button>)}</PopoverContent></Popover>
          <button type="button" disabled={!text.trim()} onClick={() => { addTask(lead.id, { text: text.trim(), dueAt: new Date(when).getTime(), reminder, assigneeId: who, sync, repeat }); setText('') }} className="h-8 rounded-md bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Add task</button>
        </div>
      </Card>
      <ul className="space-y-2">{open.length === 0 && <li className="text-xs text-muted">No open tasks.</li>}{open.map(row)}</ul>
      <label className="flex items-center gap-2 text-xs"><input type="checkbox" role="switch" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} className="accent-[var(--brand-strong)]" />Show completed ({done.length})</label>
      {showDone && <ul className="space-y-2">{done.map(row)}</ul>}
      <TaskDialog leadId={lead.id} taskId={dlg} open={!!dlg} onOpenChange={(o) => !o && setDlg(null)} />
    </div>
  )
}
