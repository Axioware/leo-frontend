import { DndContext, closestCenter, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import { SaveBar } from '@/components/admin/SaveBar'
import { SegmentedField } from '@/components/admin/SegmentedField'
import { Switch } from '@/components/admin/ToggleRow'
import { useState } from 'react'
import { useTeamStore } from '@/stores/team.store'
import type { Distribution } from '@/types/admin'

function Row({ id, name, d, set }: { id: string; name: string; d: Distribution; set: (p: Partial<Distribution>) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id })
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className="flex items-center gap-3 border-b border-line bg-surface px-3 py-2 text-xs last:border-0">
      <button type="button" aria-label={`Reorder ${name}`} {...attributes} {...listeners} className="cursor-grab text-muted"><GripVertical className="size-4" /></button>
      <span className="flex-1 font-medium">{name}</span>
      {d.mode === 'weighted' && <input type="number" min={0} max={100} aria-label={`${name} weight`} value={d.weights[id] ?? 0} onChange={(e) => set({ weights: { ...d.weights, [id]: Number(e.target.value) } })} className="h-8 w-16 rounded-md border border-line bg-paper px-2" />}
      <label className="flex items-center gap-1.5">Call-in<Switch checked={d.callIn[id] ?? false} onChange={(b) => set({ callIn: { ...d.callIn, [id]: b } })} label={`${name} call-in`} /></label>
      <label className="flex items-center gap-1.5">Gets leads<Switch checked={d.enabled[id] ?? false} onChange={(b) => set({ enabled: { ...d.enabled, [id]: b } })} label={`${name} gets leads`} /></label>
    </li>
  )
}

export function DistributionPanel() {
  const saved = useTeamStore((s) => s.distribution)
  const members = useTeamStore((s) => s.members)
  const apply = useTeamStore((s) => s.setDistribution)
  const [d, setD] = useState(saved)
  const set = (p: Partial<Distribution>) => setD((x) => ({ ...x, ...p }))
  const name = (id: string) => members.find((m) => m.id === id)?.name ?? id
  const total = d.order.filter((id) => d.enabled[id]).reduce((a, id) => a + (d.weights[id] ?? 0), 0)
  const bad = d.mode === 'weighted' && total !== 100
  const onEnd = (e: DragEndEvent) => { if (e.over && e.active.id !== e.over.id) set({ order: arrayMove(d.order, d.order.indexOf(String(e.active.id)), d.order.indexOf(String(e.over.id))) }) }
  const pick = (k: keyof Distribution['defaults'], label: string) => <label className="space-y-1 text-xs"><span className="text-eyebrow">{label}</span><select aria-label={label} value={d.defaults[k]} onChange={(e) => set({ defaults: { ...d.defaults, [k]: e.target.value } })} className="h-9 w-full rounded-lg border border-line bg-paper px-2"><option value="">Nobody</option>{members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
  return (
    <div className="space-y-4">
      <SegmentedField label="Distribution mode" value={d.mode} onChange={(mode) => set({ mode })} options={[{ value: 'round', label: 'Round robin' }, { value: 'weighted', label: 'Weighted' }, { value: 'open', label: 'Open pool' }]} />
      <DndContext collisionDetection={closestCenter} onDragEnd={onEnd}><SortableContext items={d.order} strategy={verticalListSortingStrategy}><ul className="overflow-hidden rounded-xl border border-line">{d.order.map((id) => <Row key={id} id={id} name={name(id)} d={d} set={set} />)}</ul></SortableContext></DndContext>
      {d.mode === 'weighted' && <p role={bad ? 'alert' : 'status'} className={`text-xs ${bad ? 'text-danger' : 'text-success'}`}>Weights total {total}%{bad ? ' — they must add up to 100%.' : ' ✓'}</p>}
      <div className="flex flex-wrap gap-6 text-xs"><label className="flex items-center gap-2"><Switch checked={d.smart} onChange={(smart) => set({ smart })} label="Smart distribution" />Smart distribution</label><label className="flex items-center gap-2"><Switch checked={d.teamsRR} onChange={(teamsRR) => set({ teamsRR })} label="Teams round-robin" />Teams round-robin</label></div>
      <div className="grid gap-3 sm:grid-cols-3">{pick('underwriter', 'Default underwriter')}{pick('dispo', 'Default dispositions')}{pick('tc', 'Default TC')}</div>
      <SaveBar dirty={JSON.stringify(d) !== JSON.stringify(saved)} disabled={bad} onSave={() => apply(d)} />
    </div>
  )
}
