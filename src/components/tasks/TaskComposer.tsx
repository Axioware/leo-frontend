import { useEffect, useRef, useState } from 'react'
import { Bold, Italic, Underline } from 'lucide-react'
import { AssigneeSelect } from '@/components/tasks/AssigneeSelect'
import { DueSelect } from '@/components/tasks/DueSelect'
import { RepeatControl, type RepeatValue } from '@/components/tasks/RepeatControl'
import { Card } from '@/components/ui-shared/Card'
import { CURRENT_TASK_USER, dueFromOption, type DueOption } from '@/lib/tasks'
import { useCrmStore } from '@/stores/crm.store'
import { useTasksStore } from '@/stores/tasks.store'
import { useUiStore } from '@/stores/ui.store'
import { cn } from '@/lib/utils'

const fmt = (on: boolean) => cn('rounded p-1.5 hover:bg-ink/10', on ? 'bg-brand/20 text-brand' : 'text-muted')

/** Day-click on the calendar presets the due date through `presetDue` (a datetime-local string). */
export function TaskComposer({ presetDue, focusSignal }: { presetDue?: string; focusSignal?: number }) {
  const addTask = useTasksStore((s) => s.addTask)
  const leads = useCrmStore((s) => s.leads)
  const toast = useUiStore((s) => s.showToast)
  const area = useRef<HTMLTextAreaElement>(null)
  const [text, setText] = useState('')
  const [flags, setFlags] = useState({ bold: false, italic: false, underline: false })
  const [option, setOption] = useState<DueOption>('today')
  const [custom, setCustom] = useState('')
  const [who, setWho] = useState(CURRENT_TASK_USER)
  const [sync, setSync] = useState(false)
  const [repeat, setRepeat] = useState<RepeatValue>({ on: false, every: 1, unit: 'week' })
  const [leadId, setLeadId] = useState('')

  useEffect(() => { if (presetDue) { setOption('custom'); setCustom(presetDue) } }, [presetDue])
  useEffect(() => { if (focusSignal) area.current?.focus() }, [focusSignal])

  const submit = () => {
    if (!text.trim()) return
    addTask({ title: text.trim(), assigneeId: who, ...flags, dueAt: dueFromOption(option, custom), sync, repeat: repeat.on ? { every: repeat.every, unit: repeat.unit } : null, leadId: leadId || null })
    toast('Simulated: task added locally.')
    setText(''); setFlags({ bold: false, italic: false, underline: false }); setOption('today'); setSync(false); setRepeat({ on: false, every: 1, unit: 'week' }); setLeadId('')
  }
  return (
    <Card className="space-y-3 focus-within:border-brand">
      <div className="flex gap-1" role="group" aria-label="Formatting">
        <button type="button" aria-label="Bold" aria-pressed={flags.bold} onClick={() => setFlags((f) => ({ ...f, bold: !f.bold }))} className={fmt(flags.bold)}><Bold className="size-3.5" /></button>
        <button type="button" aria-label="Italic" aria-pressed={flags.italic} onClick={() => setFlags((f) => ({ ...f, italic: !f.italic }))} className={fmt(flags.italic)}><Italic className="size-3.5" /></button>
        <button type="button" aria-label="Underline" aria-pressed={flags.underline} onClick={() => setFlags((f) => ({ ...f, underline: !f.underline }))} className={fmt(flags.underline)}><Underline className="size-3.5" /></button>
      </div>
      <textarea ref={area} aria-label="New task" rows={2} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit() }} placeholder="Add a task, e.g. Call John back about the Pensacola house"
        className={cn('w-full resize-none bg-transparent text-sm outline-none placeholder:text-muted-2', flags.bold && 'font-bold', flags.italic && 'italic', flags.underline && 'underline')} />
      <div className="flex flex-wrap items-center gap-3">
        <DueSelect option={option} onOption={setOption} custom={custom} onCustom={setCustom} />
        <AssigneeSelect value={who} onChange={setWho} />
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={sync} onChange={(e) => setSync(e.target.checked)} className="accent-[var(--brand-strong)]" />Sync to calendar</label>
        <RepeatControl value={repeat} onChange={setRepeat} />
        {/* [INFERRED] optional lead link */}
        <select aria-label="Link to a lead" value={leadId} onChange={(e) => setLeadId(e.target.value)} className="h-8 max-w-44 rounded-lg border border-line bg-paper px-2 text-xs"><option value="">No lead</option>{leads.slice(0, 40).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
        <button type="button" disabled={!text.trim()} onClick={submit} className="ml-auto h-8 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Add task</button>
      </div>
    </Card>
  )
}
