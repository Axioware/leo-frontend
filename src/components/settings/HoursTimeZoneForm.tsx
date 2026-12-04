import { useState } from 'react'
import { SaveBar } from '@/components/admin/SaveBar'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { ChipList } from '@/components/admin/ChipList'
import { Switch } from '@/components/admin/ToggleRow'
import { useSettingsStore, type HoursState } from '@/stores/settings.store'

const zones = ['America/Los_Angeles', 'America/Denver', 'America/Chicago', 'America/New_York']

export function HoursTimeZoneForm() {
  const saved = useSettingsStore((s) => s.hours)
  const patch = useSettingsStore((s) => s.patch)
  const [h, setH] = useState<HoursState>(saved)
  const [date, setDate] = useState('')
  const dirty = JSON.stringify(h) !== JSON.stringify(saved)
  return (
    <div className="space-y-4">
      <SettingsCard title="Hours & time zone" description="When Atlas books appointments and sends texts.">
        <label className="block space-y-1 text-xs"><span className="text-eyebrow">Time zone</span><select aria-label="Time zone" value={h.tz} onChange={(e) => setH({ ...h, tz: e.target.value })} className="h-9 w-full rounded-lg border border-line bg-paper px-2.5">{zones.map((z) => <option key={z}>{z}</option>)}</select></label>
        <div className="space-y-1.5">{Object.entries(h.days).map(([d, v]) => (
          <div key={d} className="flex items-center gap-3 text-xs"><span className="w-10 font-medium">{d}</span><Switch checked={v.on} onChange={(on) => setH({ ...h, days: { ...h.days, [d]: { ...v, on } } })} label={`${d} open`} />
            <input type="time" aria-label={`${d} opens`} disabled={!v.on} value={v.open} onChange={(e) => setH({ ...h, days: { ...h.days, [d]: { ...v, open: e.target.value } } })} className="h-8 rounded-md border border-line bg-paper px-2 disabled:opacity-40" />–
            <input type="time" aria-label={`${d} closes`} disabled={!v.on} value={v.close} onChange={(e) => setH({ ...h, days: { ...h.days, [d]: { ...v, close: e.target.value } } })} className="h-8 rounded-md border border-line bg-paper px-2 disabled:opacity-40" /></div>
        ))}</div>
        <div><p className="text-eyebrow mb-1">Observed holidays</p><ChipList items={h.holidays} onRemove={(x) => setH({ ...h, holidays: h.holidays.filter((y) => y !== x) })} /></div>
        <div><p className="text-eyebrow mb-1">Closed dates</p><div className="flex items-center gap-2"><input type="date" aria-label="Closed date" value={date} onChange={(e) => setDate(e.target.value)} className="h-8 rounded-md border border-line bg-paper px-2 text-xs" /><button type="button" disabled={!date} onClick={() => { setH({ ...h, closed: [...h.closed, date] }); setDate('') }} className="h-8 rounded-md border border-line px-3 text-xs">Add</button></div><div className="mt-2"><ChipList items={h.closed} onRemove={(x) => setH({ ...h, closed: h.closed.filter((y) => y !== x) })} empty="None" /></div></div>
      </SettingsCard>
      <SaveBar dirty={dirty} onSave={() => patch({ hours: h })} sticky />
    </div>
  )
}
