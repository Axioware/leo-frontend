import { useState } from 'react'
import { AssigneeSelect } from '@/components/tasks/AssigneeSelect'
import { RepeatControl, type RepeatValue } from '@/components/tasks/RepeatControl'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { format } from 'date-fns'
import { useTasksStore } from '@/stores/tasks.store'
import type { TaskPriority, TaskRecord } from '@/types/records'

const local = (ts: number | null) => (ts ? format(ts, "yyyy-MM-dd'T'HH:mm") : '')
const inp = 'h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs'

export function TaskDetailDialog({ task, onClose }: { task: TaskRecord | null; onClose: () => void }) {
  return (
    <Dialog open={!!task} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">{task && <Form key={task.id} task={task} onClose={onClose} />}</DialogContent>
    </Dialog>
  )
}

function Form({ task, onClose }: { task: TaskRecord; onClose: () => void }) {
  const { updateTask, deleteTask } = useTasksStore.getState()
  const [f, setF] = useState({ title: task.title, due: local(task.dueAt), who: task.assigneeId, notes: task.notes, priority: task.priority })
  const [repeat, setRepeat] = useState<RepeatValue>({ on: !!task.repeat, every: task.repeat?.every ?? 1, unit: task.repeat?.unit ?? 'week' })
  const [confirm, setConfirm] = useState(false)
  const save = () => { updateTask(task.id, { title: f.title.trim() || task.title, dueAt: f.due ? new Date(f.due).getTime() : null, assigneeId: f.who, notes: f.notes, priority: f.priority, repeat: repeat.on ? { every: repeat.every, unit: repeat.unit } : null }); onClose() }
  return (
    <div className="space-y-3">
      <DialogTitle>Task</DialogTitle><DialogDescription>Edits are saved locally.</DialogDescription>
      <input aria-label="Task title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={inp} />
      <div className="grid grid-cols-2 gap-2"><input type="datetime-local" aria-label="Due" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} className={inp} />
        <select aria-label="Priority" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as TaskPriority })} className={inp}><option value="low">Low priority</option><option value="normal">Normal priority</option><option value="high">High priority</option></select></div>
      <AssigneeSelect value={f.who} onChange={(who) => setF({ ...f, who })} /><RepeatControl value={repeat} onChange={setRepeat} />
      <textarea aria-label="Notes" rows={3} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="Notes" className="w-full resize-none rounded-lg border border-line bg-paper p-2 text-xs" />
      <div className="flex items-center justify-between pt-1">
        {confirm ? <span className="flex items-center gap-2 text-xs">Delete this task? <button type="button" onClick={() => { deleteTask(task.id); onClose() }} className="text-danger">Yes, delete</button><button type="button" onClick={() => setConfirm(false)} className="text-muted">No</button></span> : <button type="button" onClick={() => setConfirm(true)} className="text-xs text-danger">Delete</button>}
        <span className="flex gap-2"><button type="button" onClick={onClose} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button><button type="button" onClick={save} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">Save</button></span>
      </div>
    </div>
  )
}
