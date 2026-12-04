import { useState } from 'react'
import { format } from 'date-fns'
import { CheckSquare } from 'lucide-react'
import { Avatar } from '@/components/crm/Avatar'
import { MiniEditor } from '@/components/crm/MiniEditor'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { acqReps, dispoReps } from '@/mocks/management/people'
import { demoNow } from '@/mocks/now'
import { useCrmStore } from '@/stores/crm.store'
import { useUiStore } from '@/stores/ui.store'

export const reminderOptions = ['No reminder', 'At the scheduled time', '15 min before', '1 hour before', '1 day before']
export const toLocalInput = (ts: number) => format(ts, "yyyy-MM-dd'T'HH:mm")
const people = [...acqReps, ...dispoReps]

interface TaskDialogProps { leadId: string | null; taskId: string | null; open: boolean; onOpenChange: (o: boolean) => void }

export function TaskDialog({ leadId, taskId, open, onOpenChange }: TaskDialogProps) {
  const lead = useCrmStore((s) => s.leads.find((l) => l.id === leadId))
  const task = lead?.tasks.find((t) => t.id === taskId)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {lead && open && <TaskForm key={task?.id ?? 'new'} leadId={lead.id} sellerName={lead.name} task={task} onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function TaskForm({ leadId, sellerName, task, onClose }: { leadId: string; sellerName: string; task?: ReturnType<typeof useCrmStore.getState>['leads'][number]['tasks'][number]; onClose: () => void }) {
  const { addTask, updateTask, completeTask } = useCrmStore.getState()
  const toast = useUiStore((s) => s.showToast)
  const [text, setText] = useState(task?.text ?? '')
  const [due, setDue] = useState(toLocalInput(task?.dueAt ?? demoNow() + 86_400_000))
  const [reminder, setReminder] = useState(task?.reminder ?? 'At the scheduled time')
  const [who, setWho] = useState(task?.assigneeId ?? acqReps[0].id)
  const save = () => {
    const patch = { text, dueAt: new Date(due).getTime(), reminder, assigneeId: who }
    if (task) updateTask(leadId, task.id, patch)
    else addTask(leadId, { ...patch, sync: false, repeat: null })
    onClose()
  }
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2"><CheckSquare className="size-4 text-danger" aria-hidden /><DialogTitle>This task</DialogTitle></div>
      <DialogDescription>On {sellerName}'s deal</DialogDescription>
      <div><label className="text-eyebrow mb-1 block">Task</label><MiniEditor value={text} onChange={setText} placeholder="e.g. Follow up on the offer" /></div>
      <div className="grid grid-cols-2 gap-3">
        <label className="space-y-1"><span className="text-eyebrow">Due</span><input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} className="h-9 w-full rounded-lg border border-line bg-paper px-2 text-xs" /></label>
        <label className="space-y-1"><span className="text-eyebrow">Reminder</span><select value={reminder} onChange={(e) => setReminder(e.target.value)} className="h-9 w-full rounded-lg border border-line bg-paper px-2 text-xs">{reminderOptions.map((r) => <option key={r}>{r}</option>)}</select></label>
      </div>
      <label className="block space-y-1"><span className="text-eyebrow">For</span>
        <span className="flex items-center gap-2"><Avatar id={who} size={24} /><select value={who} onChange={(e) => setWho(e.target.value)} className="h-9 flex-1 rounded-lg border border-line bg-paper px-2 text-xs">{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></span>
      </label>
      <p className="text-[11px] text-muted">Clearing marks it done and takes it off this deal. The next open task, if there is one, shows here instead, and you can reopen it from Tasks.</p>
      <div className="flex justify-end gap-2 pt-1">
        <button type="button" onClick={() => { if (text.trim()) save(); else onClose() }} className="h-9 rounded-lg border border-line bg-surface px-4 text-xs hover:bg-ink/10">{task ? 'Keep it' : 'Cancel'}</button>
        {task ? (
          <button type="button" onClick={() => { completeTask(leadId, task.id); toast('Task cleared'); onClose() }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">Clear task</button>
        ) : (
          <button type="button" disabled={!text.trim()} onClick={save} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Add task</button>
        )}
      </div>
    </div>
  )
}
