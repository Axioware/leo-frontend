import { GripVertical } from 'lucide-react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ActionTypeTabs, actionTypes } from '@/components/automations/ActionTypeTabs'
import { StepCard } from '@/components/admin/StepCard'
import { NumberWithUnit } from '@/components/admin/NumberWithUnit'
import { InfoPopover } from '@/components/management/InfoPopover'
import { FormField, inputCls } from '@/components/forms/FormField'
import { MergeFieldTextarea } from '@/components/forms/MergeFieldTextarea'
import { allStageOptions } from '@/lib/boards'
import { adminMergeFields } from '@/mocks/admin'
import { useAutomationsStore } from '@/stores/automations.store'
import type { DripAction, DripStep } from '@/types/admin'

const fmt = (f: string) => `{{${f}}}`
const newAction = (): DripAction => ({ id: `a_${Math.random().toString(36).slice(2, 7)}`, type: 'sms', text: '', subject: '', title: '', dueValue: 1, assignee: 'Lead owner', campaignId: '', stageId: '' })

function ActionEditor({ a, onChange, onRemove, canRemove, drips }: { a: DripAction; onChange: (p: Partial<DripAction>) => void; onRemove: () => void; canRemove: boolean; drips: { id: string; name: string }[] }) {
  const hint = actionTypes.find((x) => x.id === a.type)?.hint
  return (
    <div className="space-y-2 rounded-lg border border-line bg-paper/40 p-3">
      <div className="flex items-center gap-2"><span className="text-eyebrow flex items-center gap-1">Executed Action*<InfoPopover text="What this step does when its delay passes." label="About executed action" /></span>{canRemove && <button type="button" onClick={onRemove} className="ml-auto text-[11px] text-danger">Remove action</button>}</div>
      <ActionTypeTabs value={a.type} onChange={(type) => onChange({ type })} /><p className="text-[11px] text-muted">{hint}</p>
      {(a.type === 'sms' || a.type === 'email') && (<>
        {a.type === 'email' && <FormField label="Subject"><input aria-label="Email subject" value={a.subject} onChange={(e) => onChange({ subject: e.target.value })} className={inputCls} /></FormField>}
        <FormField label={a.type === 'sms' ? 'Message Text*' : 'Body*'} hint={a.type === 'sms' ? 'Ends with "Reply STOP to opt out." Type { to pick a merge field.' : undefined}><MergeFieldTextarea label={a.type === 'sms' ? 'Message text' : 'Email body'} rows={3} value={a.text} onChange={(text) => onChange({ text })} items={adminMergeFields} format={fmt} /></FormField>
      </>)}
      {a.type === 'task' && <div className="grid gap-2 sm:grid-cols-3"><FormField label="Title"><input aria-label="Task title" value={a.title} onChange={(e) => onChange({ title: e.target.value })} className={inputCls} /></FormField><FormField label="Due in (days)"><input type="number" min={0} aria-label="Due in days" value={a.dueValue} onChange={(e) => onChange({ dueValue: Number(e.target.value) })} className={inputCls} /></FormField><FormField label="Assignee"><select aria-label="Assignee" value={a.assignee} onChange={(e) => onChange({ assignee: e.target.value })} className={inputCls}>{['Lead owner', 'Acquisitions', 'Dispositions'].map((x) => <option key={x}>{x}</option>)}</select></FormField></div>}
      {a.type === 'campaign' && <FormField label="Campaign"><select aria-label="Campaign" value={a.campaignId} onChange={(e) => onChange({ campaignId: e.target.value })} className={inputCls}><option value="">Pick a campaign</option>{drips.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></FormField>}
      {a.type === 'move' && <FormField label="Board / column"><select aria-label="Column" value={a.stageId} onChange={(e) => onChange({ stageId: e.target.value })} className={inputCls}><option value="">Pick a column</option>{allStageOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select></FormField>}
    </div>
  )
}

interface Props { step: DripStep; index: number; onChange: (s: DripStep) => void; onRemove: () => void; canRemove: boolean }

export function DripStepCard({ step, index, onChange, onRemove, canRemove }: Props) {
  const drips = useAutomationsStore((s) => s.drips)
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: step.id })
  const patchAction = (id: string, p: Partial<DripAction>) => onChange({ ...step, actions: step.actions.map((a) => (a.id === id ? { ...a, ...p } : a)) })
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}>
      <StepCard title={`Step ${index + 1}`} onRemove={canRemove ? onRemove : undefined} handle={<button type="button" aria-label={`Drag step ${index + 1}`} className="cursor-grab text-muted" {...attributes} {...listeners}><GripVertical className="size-4" /></button>}>
        <FormField label={index === 0 ? 'Delay before first step*' : 'Delay after previous step*'}><NumberWithUnit label={`Step ${index + 1} delay`} value={step.delayValue} unit={step.delayUnit} onChange={(delayValue, delayUnit) => onChange({ ...step, delayValue, delayUnit })} /></FormField>
        {step.actions.map((a) => <ActionEditor key={a.id} a={a} drips={drips} canRemove={step.actions.length > 1} onChange={(p) => patchAction(a.id, p)} onRemove={() => onChange({ ...step, actions: step.actions.filter((x) => x.id !== a.id) })} />)}
        <button type="button" onClick={() => onChange({ ...step, actions: [...step.actions, newAction()] })} className="w-full rounded-lg border border-dashed border-line py-2 text-xs text-brand hover:bg-ink/5">+ Add action</button>
      </StepCard>
    </div>
  )
}
export { newAction }
