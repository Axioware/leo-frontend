import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useState } from 'react'
import { SaveBar } from '@/components/admin/SaveBar'
import { SegmentedField } from '@/components/admin/SegmentedField'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { Switch } from '@/components/admin/ToggleRow'
import { aiSpend, models } from '@/mocks/admin'
import { useAiStore } from '@/stores/ai.store'

export function NotesPanel() {
  const mode = useAiStore((s) => s.notesMode)
  const patch = useAiStore((s) => s.patch)
  return <SettingsCard title="AI notes" description="How Atlas writes call notes."><SegmentedField label="Mode" value={mode} onChange={(notesMode) => patch({ notesMode })} options={[{ value: 'semi', label: 'Semi-automatic' }, { value: 'auto', label: 'Automatic' }, { value: 'manual', label: 'Manual' }]} hint={{ semi: 'Atlas drafts, you approve.', auto: 'Atlas saves notes on its own.', manual: 'Atlas never writes notes.' }[mode]} /></SettingsCard>
}

export function MorningPanel() {
  const saved = useAiStore((s) => s.morning)
  const patch = useAiStore((s) => s.patch)
  const [m, setM] = useState(saved)
  return <div className="space-y-4"><SettingsCard title="Morning report" description="A summary shown in the app. Nothing is emailed."><label className="flex items-center gap-2 text-xs"><Switch checked={m.on} onChange={(on) => setM({ ...m, on })} label="Morning report" />Send each morning</label><label className="block space-y-1 text-xs"><span className="text-eyebrow">Time</span><input type="time" aria-label="Report time" value={m.time} onChange={(e) => setM({ ...m, time: e.target.value })} className="h-9 rounded-lg border border-line bg-paper px-2" /></label></SettingsCard><SaveBar dirty={JSON.stringify(m) !== JSON.stringify(saved)} onSave={() => patch({ morning: m })} /></div>
}

export function ModelPanel() {
  const { modelId, spendCap, aiEnabled } = useAiStore()
  const patch = useAiStore((s) => s.patch)
  const [cap, setCap] = useState(spendCap)
  return (
    <div className="space-y-4">
      <SettingsCard title="Atlas AI" description="Turn off to disable every AI feature, including Atlas Chat."><label className="flex items-center gap-2 text-xs"><Switch checked={aiEnabled} onChange={(b) => patch({ aiEnabled: b })} label="Atlas AI enabled" />{aiEnabled ? 'On' : 'Off'}</label></SettingsCard>
      <div className={aiEnabled ? '' : 'pointer-events-none opacity-50'}>
        <SettingsCard title="Model" description="Fake models for the demo. No provider is called.">{models.map((m) => <label key={m.id} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-xs ${modelId === m.id ? 'border-brand bg-brand-soft/30' : 'border-line'}`}><input type="radio" name="model" checked={modelId === m.id} onChange={() => patch({ modelId: m.id })} /><span className="flex-1 font-medium">{m.name}{m.recommended ? ' · Recommended' : ''}</span><span className="text-muted">${m.inPrice}/${m.outPrice} per 1M tokens</span></label>)}</SettingsCard>
        <SettingsCard title="Usage, last 14 days"><div className="h-40"><ResponsiveContainer width="100%" height="100%"><BarChart data={aiSpend.map((v, i) => ({ d: i + 1, v }))}><XAxis dataKey="d" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} width={30} /><Tooltip formatter={(v) => `$${v}`} /><Bar dataKey="v" fill="var(--color-brand)" radius={3} /></BarChart></ResponsiveContainer></div>
          <label className="flex items-center gap-2 text-xs">Monthly spend cap $<input type="number" aria-label="Spend cap" value={cap} onChange={(e) => setCap(Number(e.target.value))} className="h-8 w-24 rounded-md border border-line bg-paper px-2" /></label></SettingsCard>
        <SaveBar dirty={cap !== spendCap} onSave={() => patch({ spendCap: cap })} />
      </div>
    </div>
  )
}
