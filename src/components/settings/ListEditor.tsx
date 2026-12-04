import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { SettingsCard } from '@/components/admin/SettingsCard'

/** Simple add / rename / remove list used by Deals settings and Lead Tags. */
export function ListEditor({ title, description, items, onChange }: { title: string; description?: string; items: string[]; onChange: (v: string[]) => void }) {
  const [v, setV] = useState('')
  return (
    <SettingsCard title={title} description={description}>
      <ul className="space-y-1.5">{items.map((it, i) => (
        <li key={`${it}-${i}`} className="flex items-center gap-2"><input aria-label={`${title} ${i + 1}`} value={it} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} className="h-8 flex-1 rounded-md border border-line bg-paper px-2 text-xs" /><button type="button" aria-label={`Remove ${it}`} onClick={() => onChange(items.filter((_, j) => j !== i))} className="rounded p-1.5 text-muted hover:text-danger"><Trash2 className="size-3.5" /></button></li>
      ))}</ul>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (v.trim()) { onChange([...items, v.trim()]); setV('') } }}><input aria-label={`Add to ${title}`} value={v} onChange={(e) => setV(e.target.value)} placeholder="Add…" className="h-8 flex-1 rounded-md border border-line bg-paper px-2 text-xs" /><button type="submit" className="h-8 rounded-md border border-line px-3 text-xs">Add</button></form>
    </SettingsCard>
  )
}
