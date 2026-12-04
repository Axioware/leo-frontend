import { useState } from 'react'
import { SaveBar } from '@/components/admin/SaveBar'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { SegmentedField } from '@/components/admin/SegmentedField'
import { Switch } from '@/components/admin/ToggleRow'
import { OpenersDialog } from '@/components/ai/OpenersDialog'
import { TestBot } from '@/components/ai/TestBot'
import { inputCls } from '@/components/forms/FormField'
import { boardList } from '@/lib/boards'
import { qualifyOptions } from '@/mocks/admin'
import { useAiStore } from '@/stores/ai.store'
import { useTeamStore } from '@/stores/team.store'
import type { Bot } from '@/types/admin'

export function BotEditor({ bot, onClose }: { bot: Bot; onClose: () => void }) {
  const bots = useAiStore((s) => s.bots)
  const patch = useAiStore((s) => s.patch)
  const numbers = useTeamStore((s) => s.numbers)
  const [b, setB] = useState(bot)
  const [openers, setOpeners] = useState(false)
  const set = (p: Partial<Bot>) => setB((x) => ({ ...x, ...p }))
  const dirty = JSON.stringify(b) !== JSON.stringify(bot)
  const save = () => patch({ bots: bots.map((x) => (x.id === b.id ? b : x)) })
  const toggleStage = (id: string) => set({ stages: b.stages.includes(id) ? b.stages.filter((s) => s !== id) : [...b.stages, id] })
  return (
    <div className="space-y-4">
      <button type="button" onClick={onClose} className="text-xs text-brand hover:underline">← All bots</button>
      <SettingsCard title="1 · Identity"><label className="block space-y-1 text-xs"><span className="text-eyebrow">Bot name</span><input aria-label="Bot name" value={b.name} onChange={(e) => set({ name: e.target.value })} className={inputCls} /></label>
        <label className="block space-y-1 text-xs"><span className="text-eyebrow">Texts from</span><select aria-label="Texts from" value={b.textsFrom} onChange={(e) => set({ textsFrom: e.target.value })} className={inputCls}><option value="auto">Automatic (bot line)</option>{numbers.map((n) => <option key={n.id} value={n.id}>{n.label} · {n.number}</option>)}</select></label>
        <label className="flex items-center gap-2 text-xs"><Switch checked={b.on} onChange={(on) => set({ on })} label="Bot on" />Bot is on</label></SettingsCard>
      <SettingsCard title="2 · When it works"><SegmentedField label="Active hours" value={b.hours} onChange={(hours) => set({ hours })} options={[{ value: 'any', label: 'Any time' }, { value: 'after', label: 'After hours' }, { value: 'business', label: 'Business hours' }]} />
        <SegmentedField label="Office clock" value={b.officeClock} onChange={(officeClock) => set({ officeClock })} options={[{ value: 'any', label: 'Any' }, { value: 'after', label: 'After hours' }, { value: 'business', label: 'Business' }]} />
        <SegmentedField label="Seller clock" value={b.sellerClock} onChange={(sellerClock) => set({ sellerClock })} options={[{ value: 'any', label: 'Any time' }, { value: 'day', label: 'Daytime only' }]} /></SettingsCard>
      <SettingsCard title="3 · Goal"><div className="grid gap-2 sm:grid-cols-2">{qualifyOptions.map((o) => <button key={o.v} type="button" aria-pressed={b.qualify === o.v} onClick={() => set({ qualify: o.v })} className={`rounded-xl border p-3 text-left text-xs ${b.qualify === o.v ? 'border-brand bg-brand-soft/30' : 'border-line'}`}><b>{o.label}</b><br /><span className="text-muted">{o.desc}</span></button>)}</div></SettingsCard>
      <SettingsCard title="4 · Opening messages" description={`${b.openers.length} variations. Each must end with “Text STOP to opt out.”`}><label className="flex items-center gap-2 text-xs"><Switch checked={b.greet} onChange={(greet) => set({ greet })} label="Greet by name" />Greet by name</label><button type="button" onClick={() => setOpeners(true)} className="h-8 rounded-lg border border-line px-3 text-xs">Edit openers</button></SettingsCard>
      <SettingsCard title="5 · Context & nudges"><label className="block space-y-1 text-xs"><span className="text-eyebrow">Context for the bot</span><textarea aria-label="Context" rows={3} value={b.context} onChange={(e) => set({ context: e.target.value })} className="w-full rounded-lg border border-line bg-paper p-2.5" /></label>
        <SegmentedField label="Follow-up nudges" value={String(b.nudges) as '0' | '1' | '2'} onChange={(v) => set({ nudges: Number(v) as 0 | 1 | 2 })} options={[{ value: '0', label: 'None' }, { value: '1', label: 'One' }, { value: '2', label: 'Two' }]} /></SettingsCard>
      <SettingsCard title="6 · Special cases"><SegmentedField label="Unowned leads" value={b.unowned} onChange={(unowned) => set({ unowned })} options={[{ value: 'next', label: 'Next in rotation' }, { value: 'team', label: 'Whole team' }]} /><label className="flex items-center gap-2 text-xs"><Switch checked={b.checkBack} onChange={(checkBack) => set({ checkBack })} label="Check back later" />Check back later with quiet sellers</label></SettingsCard>
      <SettingsCard title="7 · Stages it works" description="Leads in these stages are texted by this bot.">{boardList.map((p) => <div key={p.id}><p className="text-eyebrow mb-1">{p.name}</p><div className="flex flex-wrap gap-1.5">{p.stages.map((s) => <button key={s.id} type="button" aria-pressed={b.stages.includes(s.id)} onClick={() => toggleStage(s.id)} className={`rounded-full border px-2.5 py-1 text-xs ${b.stages.includes(s.id) ? 'border-brand bg-brand-soft' : 'border-line text-muted'}`}>{s.name}</button>)}</div></div>)}</SettingsCard>
      <TestBot bot={b} />
      <SaveBar dirty={dirty} onSave={save} sticky />
      {openers && <OpenersDialog openers={b.openers} onClose={() => setOpeners(false)} onSave={(o) => { set({ openers: o }); setOpeners(false) }} />}
    </div>
  )
}
