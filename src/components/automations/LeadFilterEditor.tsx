import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SaveBar } from '@/components/admin/SaveBar'
import { InfoCallout } from '@/components/admin/InfoCallout'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { ToggleRow } from '@/components/admin/ToggleRow'
import { InfoPopover } from '@/components/management/InfoPopover'
import { inputCls } from '@/components/forms/FormField'
import { allStageOptions } from '@/lib/boards'
import { useAiStore } from '@/stores/ai.store'
import { useAutomationsStore } from '@/stores/automations.store'
import type { LeadFilter } from '@/types/admin'

const goes = [['rep', 'Leave with its rep'], ['next', 'Next on the rotation'], ['whoever', 'Whoever has it now']]
function Sel({ label, info, value, onChange, children }: { label: string; info: string; value: string; onChange: (v: string) => void; children: React.ReactNode }) {
  return <label className="block space-y-1"><span className="text-eyebrow flex items-center gap-1">{label}<InfoPopover text={info} label={`About ${label}`} /></span><select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>{children}</select></label>
}
const stages = () => allStageOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)
const goesOpts = () => goes.map(([v, l]) => <option key={v} value={v}>{l}</option>)

export function LeadFilterEditor({ filter }: { filter: LeadFilter }) {
  const upsert = useAutomationsStore((s) => s.upsert)
  const drips = useAutomationsStore((s) => s.drips)
  const bot = useAiStore((s) => s.bots[0])
  const navigate = useNavigate()
  const [d, setD] = useState(filter)
  useEffect(() => setD(filter), [filter])
  const set = (p: Partial<LeadFilter>) => setD((x) => ({ ...x, ...p }))
  const dirty = JSON.stringify(d) !== JSON.stringify(filter)
  return (
    <div className="space-y-4">
      <SettingsCard title={d.name} description={d.description} right={<span className="text-[11px] text-muted">{d.enabled ? 'On' : 'Off'}</span>}>
        <ToggleRow label="Filter enabled" checked={d.enabled} onChange={(enabled) => set({ enabled })} />
        <InfoCallout>{bot.name} works these leads · On. <button type="button" onClick={() => navigate('/settings/ai?s=bot')} className="text-brand hover:underline">Edit the bot</button></InfoCallout>
        <p className="text-eyebrow">Who gets it</p>
        <div className="grid gap-3 sm:grid-cols-2"><Sel label="Lands on" info="The column a lead lands on when this filter fires." value={d.landsOn} onChange={(landsOn) => set({ landsOn })}>{stages()}</Sel><Sel label="Goes to" info="Who owns the lead." value={d.goesTo} onChange={(goesTo) => set({ goesTo })}>{goesOpts()}</Sel></div>
        <p className="border-t border-line pt-3 text-xs font-semibold">Then, only if a bot works the lead:</p>
        <div className="space-y-3 rounded-xl border border-line p-3"><p className="text-xs font-semibold text-success">If the bot qualifies</p>
          <div className="grid gap-3 sm:grid-cols-2"><Sel label="Lands on (qualified)" info="Where a qualified lead goes." value={d.qLands} onChange={(qLands) => set({ qLands })}>{stages()}</Sel><Sel label="Goes to (qualified)" info="Who gets a qualified lead." value={d.qGoes} onChange={(qGoes) => set({ qGoes })}>{goesOpts()}</Sel></div>
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={d.qRep} onChange={(e) => set({ qRep: e.target.checked })} className="accent-[var(--brand-strong)]" />Give the rep another lead</label>
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={d.qBook} onChange={(e) => set({ qBook: e.target.checked })} className="accent-[var(--brand-strong)]" />Book an appointment</label></div>
        <div className="space-y-3 rounded-xl border border-line p-3"><p className="text-xs font-semibold text-danger">If the bot disqualifies</p>
          <div className="grid gap-3 sm:grid-cols-2"><Sel label="Lands on (disqualified)" info="Where a disqualified lead goes." value={d.dqLands} onChange={(dqLands) => set({ dqLands })}>{stages()}</Sel><Sel label="Goes to (disqualified)" info="Who gets it." value={d.dqGoes} onChange={(dqGoes) => set({ dqGoes })}>{goesOpts()}</Sel></div>
          <div className="flex flex-wrap gap-4 text-xs">{([['dqRep', 'Give the rep another lead'], ['dqBook', 'Book an appointment'], ['dqNoCall', 'No call']] as const).map(([k, l]) => <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={d[k]} onChange={(e) => set({ [k]: e.target.checked })} className="accent-[var(--brand-strong)]" />{l}</label>)}</div>
          <Sel label="Goes on this drip" info="Starts a campaign for the lead." value={d.dqDrip} onChange={(dqDrip) => set({ dqDrip })}><option value="">No drip</option>{drips.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Sel></div>
        <ToggleRow label="Count as Net leads" info="Counts leads from this filter in the Net leads reports." description={d.netLead ? 'These leads count toward Net leads.' : 'These leads are excluded from Net leads.'} checked={d.netLead} onChange={(netLead) => set({ netLead })} />
        <p className="text-[11px] text-muted">Filters run when a lead is created, before the round robin and the bot's opener.</p>
      </SettingsCard>
      <SaveBar dirty={dirty} onSave={() => upsert('leadFilters', d)} sticky />
    </div>
  )
}
