import { useState } from 'react'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { Switch } from '@/components/admin/ToggleRow'
import { InfoCallout } from '@/components/admin/InfoCallout'
import { channelList } from '@/mocks/admin'
import { useSettingsStore } from '@/stores/settings.store'

export function VendorsPanel() {
  const vendors = useSettingsStore((s) => s.vendors)
  const patch = useSettingsStore((s) => s.patch)
  const [name, setName] = useState('')
  const [channel, setChannel] = useState(channelList[0])
  const todo = vendors.filter((v) => !v.hasLine)
  const upd = (id: string, p: object) => patch({ vendors: vendors.map((v) => (v.id === id ? { ...v, ...p } : v)) })
  return (
    <div className="space-y-4">
      {todo.length > 0 && <InfoCallout variant="warning"><b>Finish setting up:</b> {todo.map((v) => v.name).join(', ')} {todo.length === 1 ? 'has' : 'have'} no phone line yet. Add one under Phone System.</InfoCallout>}
      <SettingsCard title="Add a vendor or channel">
        <form className="flex flex-wrap gap-2 text-xs" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { patch({ vendors: [...vendors, { id: `v${Date.now()}`, name: name.trim(), channel, active: true, hasLine: false, sources: [] }] }); setName('') } }}>
          <input aria-label="Vendor name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Vendor name" className="h-9 flex-1 rounded-lg border border-line bg-paper px-2.5" />
          <select aria-label="Channel" value={channel} onChange={(e) => setChannel(e.target.value)} className="h-9 rounded-lg border border-line bg-paper px-2">{channelList.map((c) => <option key={c}>{c}</option>)}</select>
          <button type="submit" className="h-9 rounded-lg bg-brand-strong px-4 font-medium text-white">Add</button></form>
      </SettingsCard>
      <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">{vendors.map((v) => (
        <li key={v.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-xs"><div className="min-w-40 flex-1"><p className="font-medium">{v.name}</p><p className="text-muted">{v.channel} · {v.sources.length} source{v.sources.length === 1 ? '' : 's'} · {v.hasLine ? 'Line set' : 'No line yet'}</p></div>
          <label className="flex items-center gap-2">Active<Switch checked={v.active} onChange={(b) => upd(v.id, { active: b })} label={`${v.name} active`} /></label>
          <button type="button" onClick={() => patch({ vendors: vendors.filter((x) => x.id !== v.id) })} className="text-danger hover:underline">Remove</button></li>
      ))}</ul>
    </div>
  )
}
