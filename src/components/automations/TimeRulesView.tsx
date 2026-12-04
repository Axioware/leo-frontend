import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { Switch } from '@/components/admin/ToggleRow'
import { TimeRuleForm } from '@/components/automations/TimeRuleForm'
import { boardForStage, stageLabel } from '@/lib/boards'
import { useAutomationsStore } from '@/stores/automations.store'
import type { TimeRule } from '@/types/admin'

export function TimeRulesView() {
  const navigate = useNavigate()
  const rules = useAutomationsStore((s) => s.timeRules)
  const { upsert, remove } = useAutomationsStore.getState()
  const [edit, setEdit] = useState<{ open: boolean; rule: TimeRule | null }>({ open: false, rule: null })
  const groups = [...new Set(rules.map((r) => boardForStage(r.stageId)?.name ?? ''))]
  return (
    <div className="space-y-4">
      <p className="text-xs leading-relaxed text-muted">Time-based rules act when a card has waited too long. Triggers: <b>Time in column</b>, <b>No activity</b>, <b>Speed to lead</b> (can pass the card to someone else) and <b>Follow-up overdue</b>. Rules are checked every few minutes during call hours. Nothing runs in the demo.</p>
      <button type="button" onClick={() => setEdit({ open: true, rule: null })} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">+ Add a rule</button>
      {groups.map((g) => (
        <SettingsCard key={g} title={g}>
          {rules.filter((r) => (boardForStage(r.stageId)?.name ?? '') === g).map((r) => (
            <div key={r.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-line p-3 text-xs">
              <span className="min-w-0 flex-1"><b>{stageLabel(r.stageId)}</b><span className="block text-muted">{r.trigger === 'Speed to lead' ? `No call within ${r.threshold} ${r.unit.replace(/s$/, '')}${r.threshold > 1 ? 's' : ''} of landing in call hours on your clock and the seller's` : `${r.trigger}: ${r.threshold} ${r.unit}`} — Alerts the card's {r.recipients.join(', ').toLowerCase()} · {r.enabled ? 'On' : 'Off'} · {r.fired ? `went off ${r.fired} times, last ${r.lastDays}d ago` : 'has not gone off'}</span></span>
              <button type="button" onClick={() => navigate('/automations/pipelines?s=stages')} className="text-brand hover:underline">See everything on this column</button>
              <button type="button" onClick={() => setEdit({ open: true, rule: r })} className="text-brand hover:underline">Edit</button>
              <Switch checked={r.enabled} onChange={(enabled) => upsert('timeRules', { ...r, enabled })} label={`${r.trigger} enabled`} />
              <button type="button" onClick={() => remove('timeRules', r.id)} className="text-danger">Delete</button>
            </div>
          ))}
        </SettingsCard>
      ))}
      {rules.length === 0 && <p className="text-xs text-muted">No rules yet.</p>}
      {edit.open && <TimeRuleForm key={edit.rule?.id ?? 'new'} open onOpenChange={(o) => setEdit((e) => ({ ...e, open: o }))} initial={edit.rule} onSave={(r) => upsert('timeRules', r)} />}
    </div>
  )
}
