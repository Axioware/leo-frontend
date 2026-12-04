import { useState } from 'react'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { useCrmStore } from '@/stores/crm.store'
import { useSettingsStore } from '@/stores/settings.store'

export function TagsPanel() {
  const tags = useSettingsStore((s) => s.tags)
  const patch = useSettingsStore((s) => s.patch)
  const [n, setN] = useState('')
  return (
    <SettingsCard title="Lead tags" description="Color labels you can put on any lead.">
      <ul className="space-y-1.5">{tags.map((t) => <li key={t.id} className="flex items-center gap-2 text-xs"><input type="color" aria-label={`${t.name} color`} value={t.color} onChange={(e) => patch({ tags: tags.map((x) => (x.id === t.id ? { ...x, color: e.target.value } : x)) })} className="size-8 rounded border border-line bg-paper" /><input aria-label={`Tag ${t.name}`} value={t.name} onChange={(e) => patch({ tags: tags.map((x) => (x.id === t.id ? { ...x, name: e.target.value } : x)) })} className="h-8 flex-1 rounded-md border border-line bg-paper px-2" /><button type="button" onClick={() => patch({ tags: tags.filter((x) => x.id !== t.id) })} className="text-danger hover:underline">Delete</button></li>)}</ul>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (n.trim()) { patch({ tags: [...tags, { id: `t${Date.now()}`, name: n.trim(), color: '#f59e0b' }] }); setN('') } }}><input aria-label="New tag" value={n} onChange={(e) => setN(e.target.value)} placeholder="New tag" className="h-8 flex-1 rounded-md border border-line bg-paper px-2 text-xs" /><button type="submit" className="h-8 rounded-md border border-line px-3 text-xs">Add tag</button></form>
    </SettingsCard>
  )
}

export function DetailsPanel() {
  const defs = useCrmStore((s) => s.fieldDefs)
  const add = useCrmStore((s) => s.addFieldDef)
  const [label, setLabel] = useState('')
  const [type, setType] = useState<'text' | 'number' | 'currency' | 'date' | 'yesno'>('text')
  return (
    <SettingsCard title="Additional details" description="Extra fields that appear on every lead.">
      <ul className="space-y-1 text-xs">{defs.map((d) => <li key={d.id} className="flex justify-between rounded-md bg-paper px-3 py-1.5"><span>{d.label}</span><span className="text-muted">{d.type}</span></li>)}</ul>
      <form className="flex gap-2 text-xs" onSubmit={(e) => { e.preventDefault(); if (label.trim()) { add({ label: label.trim(), type, section: 'Custom' }); setLabel('') } }}><input aria-label="Field label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Field label" className="h-8 flex-1 rounded-md border border-line bg-paper px-2" /><select aria-label="Field type" value={type} onChange={(e) => setType(e.target.value as typeof type)} className="h-8 rounded-md border border-line bg-paper px-2">{['text', 'number', 'currency', 'date', 'yesno'].map((t) => <option key={t}>{t}</option>)}</select><button type="submit" className="h-8 rounded-md border border-line px-3">Add field</button></form>
    </SettingsCard>
  )
}
