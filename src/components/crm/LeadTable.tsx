import { useState } from 'react'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, horizontalListSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ChevronDown, ChevronRight, GripVertical } from 'lucide-react'
import { columnById } from '@/components/crm/fields'
import { groupKey } from '@/lib/crm-filters'
import { leadPhone, nextTask, taskDueText } from '@/lib/crm'
import { pipelines, stageById } from '@/mocks/crm/pipelines'
import { cn } from '@/lib/utils'
import type { GroupId } from '@/stores/boardPrefs.store'
import type { Lead, Task } from '@/types/crm'

const PAGE = 50
const tempDot = { hot: 'bg-orange-500', warm: 'bg-amber-400', cold: 'bg-blue-400' } as const

function Th({ id, label, align, first }: { id: string; label: string; align?: 'right'; first: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id, disabled: first })
  return (
    <th ref={setNodeRef} scope="col" style={{ transform: CSS.Transform.toString(transform), transition }} className={cn('text-thead group/th sticky top-0 z-20 border-b border-line bg-thead-bg p-2 whitespace-nowrap', first && 'left-0 z-30', align === 'right' && 'text-right')}>
      <span className="inline-flex items-center gap-1">
        {!first && <button type="button" aria-label={`Drag ${label} to reorder`} className="cursor-grab opacity-0 group-hover/th:opacity-100 focus-visible:opacity-100" {...attributes} {...listeners}><GripVertical className="size-3" aria-hidden /></button>}
        {label}
      </span>
    </th>
  )
}

interface LeadTableProps {
  leads: Lead[]
  columns: string[]
  board: 'acq' | 'dispo'
  group: GroupId
  onOpen: (l: Lead) => void
  onTask: (l: Lead, t: Task | null) => void
  onMove: (leadId: string, stageId: string) => void
  onReorder: (cols: string[]) => void
}

export function LeadTable({ leads, columns, board, group, onOpen, onTask, onMove, onReorder }: LeadTableProps) {
  const [limit, setLimit] = useState(PAGE)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const defs = columns.map(columnById).filter((c): c is NonNullable<typeof c> => !!c)
  const shown = leads.slice(0, limit)
  const stageOptions = pipelines.filter((p) => p.board === board)
  const onDragEnd = (e: DragEndEvent) => {
    if (e.over && e.active.id !== e.over.id) onReorder(arrayMove(columns, columns.indexOf(String(e.active.id)), columns.indexOf(String(e.over.id))))
  }

  const cell = (l: Lead, id: string, def: NonNullable<ReturnType<typeof columnById>>) => {
    if (id === 'name') return <button type="button" onClick={() => onOpen(l)} className="flex items-center gap-2 text-left hover:underline">{board === 'dispo' && l.temperature && <span className={cn('size-2 rounded-full', tempDot[l.temperature])} aria-label={l.temperature} />}<span><span className="block font-semibold">{l.name}</span><span className="block text-[10px] font-normal text-muted">{leadPhone(l)}</span></span></button>
    if (id === 'stage') {
      return (
        <select aria-label={`Stage for ${l.name}`} value={l.stageId} onChange={(e) => onMove(l.id, e.target.value)} className="h-7 max-w-[170px] rounded-md border border-line bg-paper px-1.5 text-[11px]">
          {stageOptions.map((p) => <optgroup key={p.id} label={p.name}>{p.stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</optgroup>)}
          {!stageOptions.some((p) => p.stages.some((s) => s.id === l.stageId)) && <option value={l.stageId}>{stageById(l.stageId)?.name}</option>}
        </select>
      )
    }
    if (id === 'nextTask') {
      const t = nextTask(l)
      return t ? <button type="button" onClick={() => onTask(l, t)} className="text-left hover:underline"><span className="line-clamp-1 max-w-[200px]">{t.text}</span><span className={cn('text-[10px]', taskDueText(t).overdue ? 'text-danger' : 'text-muted')}>{taskDueText(t).text}</span></button> : <button type="button" onClick={() => onTask(l, null)} className="text-brand hover:underline">+ Add task</button>
    }
    return def.cell(l)
  }

  const groups = group === 'none' ? [{ key: 'All', items: shown }] : Object.entries(shown.reduce<Record<string, Lead[]>>((a, l) => { const k = groupKey(l, group); (a[k] ??= []).push(l); return a }, {})).map(([key, items]) => ({ key, items }))

  return (
    <div className="px-4 sm:px-6">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <div className="max-h-full overflow-auto rounded-xl border border-line bg-surface">
        <table className="w-full border-separate border-spacing-0 text-left text-[11.5px] tabular-nums">
          <thead><tr><SortableContext items={columns} strategy={horizontalListSortingStrategy}>
            {defs.map((c, i) => <Th key={c.id} id={c.id} label={c.label} align={c.align} first={i === 0} />)}
          </SortableContext></tr></thead>
          <tbody>
            {leads.length === 0 && <tr><td colSpan={defs.length} className="p-10 text-center text-muted">No leads match these filters.</td></tr>}
            {groups.map((g) => (
              <GroupRows key={g.key} name={g.key} count={g.items.length} show={group !== 'none'} collapsed={!!collapsed[g.key]} onToggle={() => setCollapsed((c) => ({ ...c, [g.key]: !c[g.key] }))} span={defs.length}>
                {g.items.map((l) => (
                  <tr key={l.id} className="group hover:bg-ink/[0.03]">
                    {defs.map((c, i) => (
                      <td key={c.id} className={cn('border-b border-line p-2 whitespace-nowrap', i === 0 && 'sticky left-0 z-10 bg-surface', c.align === 'right' && 'text-right')}>
                        {c.id === 'property' ? <button type="button" onClick={() => onOpen(l)} className="hover:underline">{c.cell(l)}</button> : cell(l, c.id, c)}
                      </td>
                    ))}
                  </tr>
                ))}
              </GroupRows>
            ))}
          </tbody>
        </table>
      </div>
      </DndContext>
      {leads.length > limit && <div className="py-3 text-center"><button type="button" onClick={() => setLimit(limit + PAGE)} className="rounded-lg border border-line bg-surface px-4 py-2 text-xs hover:bg-ink/10">Load more · {leads.length - limit} more</button></div>}
    </div>
  )
}

function GroupRows({ name, count, show, collapsed, onToggle, span, children }: { name: string; count: number; show: boolean; collapsed: boolean; onToggle: () => void; span: number; children: React.ReactNode }) {
  return (
    <>
      {show && (
        <tr><td colSpan={span} className="border-b border-l-4 border-b-line border-l-brand bg-ink/5 p-0">
          <button type="button" onClick={onToggle} aria-expanded={!collapsed} className="flex w-full items-center gap-2 px-3 py-2 text-xs font-semibold">
            {collapsed ? <ChevronRight className="size-3.5" aria-hidden /> : <ChevronDown className="size-3.5" aria-hidden />}{name}<span className="rounded-full bg-ink/10 px-2 py-0.5 text-[10px] font-normal text-muted">{count}</span>
          </button>
        </td></tr>
      )}
      {!collapsed && children}
    </>
  )
}
