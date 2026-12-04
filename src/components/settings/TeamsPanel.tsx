import { DndContext, useDraggable, useDroppable, type DragEndEvent } from '@dnd-kit/core'
import { useState } from 'react'
import { useTeamStore } from '@/stores/team.store'

function Chip({ id, name }: { id: string; name: string }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id })
  return <span ref={setNodeRef} {...attributes} {...listeners} style={transform ? { transform: `translate(${transform.x}px,${transform.y}px)` } : undefined} className="cursor-grab rounded-full border border-line bg-paper px-2.5 py-1 text-xs">{name}</span>
}
function Zone({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return <div ref={setNodeRef} className={`min-h-24 rounded-xl border p-3 ${isOver ? 'border-brand bg-brand-soft/30' : 'border-line bg-surface'}`}><p className="text-eyebrow mb-2">{title}</p><div className="flex flex-wrap gap-1.5">{children}</div></div>
}

export function TeamsPanel() {
  const { members, teams } = useTeamStore()
  const patch = useTeamStore((s) => s.patchMember)
  const setTeams = useTeamStore((s) => s.setTeams)
  const [name, setName] = useState('')
  const onEnd = (e: DragEndEvent) => { if (e.over) patch(String(e.active.id), { teamId: e.over.id === 'none' ? null : String(e.over.id) }) }
  return (
    <div className="space-y-4">
      <p className="text-xs text-muted">Drag teammates between teams. Teams are used by Lead Distribution “Teams round-robin”.</p>
      <DndContext onDragEnd={onEnd}>
        <div className="grid gap-3 sm:grid-cols-2">
          {teams.map((t) => <Zone key={t.id} id={t.id} title={t.name}>{members.filter((m) => m.teamId === t.id).map((m) => <Chip key={m.id} id={m.id} name={m.name} />)}</Zone>)}
          <Zone id="none" title="No team">{members.filter((m) => !m.teamId).map((m) => <Chip key={m.id} id={m.id} name={m.name} />)}</Zone>
        </div>
      </DndContext>
      <div className="flex gap-2 text-xs"><input aria-label="New team name" value={name} onChange={(e) => setName(e.target.value)} placeholder="New team name" className="h-9 rounded-lg border border-line bg-paper px-2.5" /><button type="button" disabled={!name.trim()} onClick={() => { setTeams([...teams, { id: `tm${Date.now()}`, name: name.trim() }]); setName('') }} className="h-9 rounded-lg border border-line px-3">Add team</button></div>
    </div>
  )
}
