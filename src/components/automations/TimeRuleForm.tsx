import { useState } from 'react'
import { z } from 'zod'
import { NumberWithUnit } from '@/components/admin/NumberWithUnit'
import { ToggleRow } from '@/components/admin/ToggleRow'
import { FormField, inputCls } from '@/components/forms/FormField'
import { RecordFormDialog } from '@/components/forms/RecordFormDialog'
import { allStageOptions } from '@/lib/boards'
import { timeTriggers } from '@/mocks/admin'
import type { TimeRule } from '@/types/admin'

const schema = z.object({ threshold: z.number().min(1, 'At least 1'), actions: z.array(z.string()).min(1, 'Pick at least one action'), recipients: z.array(z.string()) })
const actionOpts = [['move', 'Move on'], ['alert', 'Alert people'], ['task', 'Add a task'], ['drip', 'Start a drip'], ['bot', 'Turn on a bot']]
const recipOpts = ['Rep', 'Admins', 'Managers']
const toggleIn = (a: string[], v: string) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v])

export function TimeRuleForm({ open, onOpenChange, initial, onSave }: { open: boolean; onOpenChange: (o: boolean) => void; initial: TimeRule | null; onSave: (r: TimeRule) => void }) {
  const blank: TimeRule = { id: `tr_${Date.now()}`, stageId: 'a-new', trigger: timeTriggers[0], threshold: 1, unit: 'hours', businessOnly: false, actions: ['alert'], recipients: ['Rep'], enabled: true, fired: 0, lastDays: null }
  const [r, setR] = useState<TimeRule>(initial ?? blank)
  const parsed = schema.safeParse(r)
  const err = parsed.success ? undefined : parsed.error.issues[0].message
  const set = (p: Partial<TimeRule>) => setR((x) => ({ ...x, ...p }))
  return (
    <RecordFormDialog open={open} onOpenChange={onOpenChange} title={initial ? 'Edit rule' : 'Add a rule'} submitLabel="Save rule" disabled={!!err} onSubmit={() => { if (!err) { onSave(r); onOpenChange(false) } }}>
      <FormField label="Column"><select aria-label="Column" value={r.stageId} onChange={(e) => set({ stageId: e.target.value })} className={inputCls}>{allStageOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select></FormField>
      <FormField label="Trigger"><select aria-label="Trigger" value={r.trigger} onChange={(e) => set({ trigger: e.target.value })} className={inputCls}>{timeTriggers.map((t) => <option key={t}>{t}</option>)}</select></FormField>
      <FormField label="Threshold" error={err && !parsed.success && parsed.error.issues[0].path[0] === 'threshold' ? err : undefined}><NumberWithUnit label="Threshold" value={r.threshold} unit={r.unit} onChange={(threshold, unit) => set({ threshold, unit })} /></FormField>
      <ToggleRow label="Business hours only" description="Count only call hours on your clock and the seller's." checked={r.businessOnly} onChange={(businessOnly) => set({ businessOnly })} />
      <FormField label="Actions" error={err && r.actions.length === 0 ? err : undefined}><span className="flex flex-wrap gap-1.5">{actionOpts.map(([id, l]) => <label key={id} className="flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-xs"><input type="checkbox" checked={r.actions.includes(id)} onChange={() => set({ actions: toggleIn(r.actions, id) })} className="accent-[var(--brand-strong)]" />{l}</label>)}</span></FormField>
      <FormField label="Alert recipients"><span className="flex flex-wrap gap-1.5">{recipOpts.map((id) => <label key={id} className="flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-xs"><input type="checkbox" checked={r.recipients.includes(id)} onChange={() => set({ recipients: toggleIn(r.recipients, id) })} className="accent-[var(--brand-strong)]" />{id}</label>)}</span></FormField>
      <ToggleRow label="Enabled" checked={r.enabled} onChange={(enabled) => set({ enabled })} />
    </RecordFormDialog>
  )
}
