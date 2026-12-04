import { DndContext, closestCenter, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { format } from 'date-fns'
import { GripVertical } from 'lucide-react'
import { useState } from 'react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Sheet } from '@/components/ui/sheet'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { seedSops } from '@/mocks/records/sops'
import { useAiStore } from '@/stores/ai.store'
import type { Review } from '@/types/admin'

const sops = seedSops()

function Crit({ c, onChange, onRemove }: { c: Review['criteria'][number]; onChange: (p: Partial<Review['criteria'][number]>) => void; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: c.id })
  return <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className="flex items-center gap-2 text-xs"><button type="button" aria-label="Reorder" {...attributes} {...listeners} className="cursor-grab text-muted"><GripVertical className="size-4" /></button><input aria-label="Criterion" value={c.label} onChange={(e) => onChange({ label: e.target.value })} className="h-8 flex-1 rounded-md border border-line bg-paper px-2" /><input type="number" aria-label="Weight" value={c.weight} onChange={(e) => onChange({ weight: Number(e.target.value) })} className="h-8 w-16 rounded-md border border-line bg-paper px-2" /><button type="button" onClick={onRemove} className="text-danger">✕</button></li>
}

function ReviewEditor({ r, onClose }: { r: Review; onClose: () => void }) {
  const reviews = useAiStore((s) => s.reviews)
  const patch = useAiStore((s) => s.patch)
  const [d, setD] = useState(r)
  const total = d.criteria.reduce((a, c) => a + c.weight, 0)
  const onEnd = (e: DragEndEvent) => { if (e.over && e.active.id !== e.over.id) { const ids = d.criteria.map((c) => c.id); setD({ ...d, criteria: arrayMove(d.criteria, ids.indexOf(String(e.active.id)), ids.indexOf(String(e.over.id))) }) } }
  const save = () => { const next = { ...d, version: d.version + 1, history: [...d.history, { version: d.version + 1, at: Date.now(), note: 'Edited' }] }; patch({ reviews: reviews.map((x) => (x.id === r.id ? next : x)) }); onClose() }
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose() }}><DialogContent className="sm:max-w-xl"><DialogTitle>Edit review · {r.name}</DialogTitle>
      <div className="space-y-3 text-xs"><input aria-label="Review name" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} className="h-9 w-full rounded-lg border border-line bg-paper px-2.5" />
        <DndContext collisionDetection={closestCenter} onDragEnd={onEnd}><SortableContext items={d.criteria.map((c) => c.id)} strategy={verticalListSortingStrategy}><ul className="space-y-1.5">{d.criteria.map((c) => <Crit key={c.id} c={c} onChange={(p) => setD({ ...d, criteria: d.criteria.map((x) => (x.id === c.id ? { ...x, ...p } : x)) })} onRemove={() => setD({ ...d, criteria: d.criteria.filter((x) => x.id !== c.id) })} />)}</ul></SortableContext></DndContext>
        <button type="button" onClick={() => setD({ ...d, criteria: [...d.criteria, { id: `c${Date.now()}`, label: 'New criterion', weight: 0 }] })} className="h-8 rounded-lg border border-line px-3">Add criterion</button>
        <p role={total === 100 ? 'status' : 'alert'} className={total === 100 ? 'text-success' : 'text-danger'}>Weights total {total}%{total === 100 ? ' ✓' : ' — must be 100%'}</p>
        <div><p className="text-eyebrow mb-1">Scripts from SOPs</p><div className="flex flex-wrap gap-1.5">{sops.map((s) => <button key={s.id} type="button" aria-pressed={d.scripts.includes(s.id)} onClick={() => setD({ ...d, scripts: d.scripts.includes(s.id) ? d.scripts.filter((x) => x !== s.id) : [...d.scripts, s.id] })} className={`rounded-full border px-2.5 py-1 ${d.scripts.includes(s.id) ? 'border-brand bg-brand-soft' : 'border-line text-muted'}`}>{s.title}</button>)}</div></div>
        <div className="flex justify-end"><button type="button" disabled={total !== 100} onClick={save} className="h-9 rounded-lg bg-brand-strong px-4 text-white disabled:opacity-40">Save new version</button></div></div></DialogContent></Dialog>
  )
}

export function ReviewsPanel() {
  const reviews = useAiStore((s) => s.reviews)
  const [edit, setEdit] = useState<Review | null>(null)
  const [hist, setHist] = useState<Review | null>(null)
  return (
    <div className="space-y-3">{reviews.map((r) => <SettingsCard key={r.id} title={`${r.name} · v${r.version}`} description={r.description} right={<span className="flex gap-3 text-xs"><button type="button" onClick={() => setHist(r)} className="text-muted hover:underline">History</button><button type="button" onClick={() => setEdit(r)} className="rounded-lg border border-line px-3 py-1.5">Edit</button></span>}><p className="text-xs text-muted">{r.criteria.length} criteria · {r.scripts.length} scripts</p></SettingsCard>)}
      {edit && <ReviewEditor r={edit} onClose={() => setEdit(null)} />}
      <Sheet open={!!hist} onOpenChange={(o) => { if (!o) setHist(null) }} title={`History · ${hist?.name ?? ''}`}>{hist && <ul className="space-y-2 p-4 text-xs">{[...hist.history].reverse().map((h) => <li key={h.version} className="rounded-lg border border-line p-3">v{h.version} · {format(h.at, 'MMM d, yyyy')} · {h.note}</li>)}</ul>}</Sheet>
    </div>
  )
}
