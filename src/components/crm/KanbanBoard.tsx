import { useMemo, useState } from 'react'
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCorners, useDroppable, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ChevronsLeft, ChevronsRight } from 'lucide-react'
import { ColumnEditPopover } from '@/components/crm/ColumnEditPopover'
import { LeadCard } from '@/components/crm/LeadCard'
import { formatMoney } from '@/lib/format'
import { stagesForColumn } from '@/mocks/crm/pipelines'
import { cn } from '@/lib/utils'
import type { Lead, Pipeline, Stage, Task } from '@/types/crm'

const PAGE = 25

interface KanbanProps {
  board: 'acq' | 'dispo'
  pipeline: Pipeline
  leads: Lead[]
  fields: string[]
  overrides: Record<string, { name?: string; color?: string }>
  highlightId: string | null
  ucFolded: boolean
  onToggleFold: () => void
  onOpen: (l: Lead) => void
  onTask: (l: Lead, t: Task) => void
  onClearOpen: (l: Lead) => void
  onMove: (leadId: string, toStageId: string) => void
  onEditColumn: (stageId: string, patch: { name: string; color: string }) => void
}

function SortableCard({ lead, ...rest }: { lead: Lead } & Omit<React.ComponentProps<typeof LeadCard>, 'lead'>) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: lead.id })
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.35 : 1 }} {...attributes} {...listeners} aria-label={`${lead.properties[0]?.address ?? 'No address yet'}, ${lead.name}`}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); rest.onOpen(lead) } else listeners?.onKeyDown?.(e) }}
      className="cursor-grab touch-manipulation outline-none focus-visible:ring-1 focus-visible:ring-brand rounded-lg">
      <LeadCard lead={lead} {...rest} focusable={false} />
    </div>
  )
}

function Column({ stage, items, total, children, fold, onFold, onEdit, name, color, showTotal, loadMore, remaining }: {
  stage: Stage; items: string[]; total: number; children: React.ReactNode; fold?: boolean; onFold?: () => void; onEdit: (p: { name: string; color: string }) => void
  name: string; color: string; showTotal: boolean; loadMore: () => void; remaining: number
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `col:${stage.id}` })
  if (fold) {
    return (
      <button type="button" onClick={onFold} aria-label={`Unfold ${name}`} className="flex w-10 shrink-0 flex-col items-center gap-3 rounded-xl border border-line bg-paper/60 py-3 text-xs text-muted hover:text-ink">
        <ChevronsRight className="size-4" aria-hidden />
        <span className="[writing-mode:vertical-rl] font-semibold">{name}</span>
        <span className="rounded-full bg-ink/10 px-1.5 py-0.5 text-[10px]">{items.length}</span>
      </button>
    )
  }
  return (
    <section aria-label={name} className={cn('flex h-full w-[236px] shrink-0 flex-col rounded-xl border border-line bg-black/20 transition-colors', isOver && 'border-brand/60 bg-brand/5')} style={{ borderTopColor: color, borderTopWidth: 3 }}>
      <header className="mx-2 mt-1 flex items-center gap-2 border-b-2 px-1 py-2" style={{ borderBottomColor: color }}>
        <span className="size-2 shrink-0 rounded-full" style={{ background: color }} aria-hidden />
        <h2 className="min-w-0 flex-1 truncate text-[13px] font-semibold" title={name}>{name}</h2>
        {showTotal && <span className="text-[11px] font-semibold text-success">{formatMoney(total)}</span>}
        <span className="rounded-full bg-ink/10 px-2 py-0.5 text-[10px] text-muted">{items.length.toLocaleString()}</span>
        {onFold && <button type="button" aria-label="Fold the under-contract columns away" onClick={onFold} className="rounded p-1 text-muted hover:text-ink"><ChevronsLeft className="size-3.5" aria-hidden /></button>}
        <ColumnEditPopover name={name} color={color} onSave={onEdit} />
      </header>
      <div ref={setNodeRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto px-2 pb-3">
        <SortableContext items={items} strategy={verticalListSortingStrategy}>{children}</SortableContext>
        {items.length === 0 && <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-line text-[11px] text-muted-2">Drag a card here</div>}
        {remaining > 0 && <button type="button" onClick={loadMore} className="w-full rounded-lg border border-line py-1.5 text-[11px] text-muted hover:text-ink">Load more · {remaining} more</button>}
      </div>
    </section>
  )
}

export function KanbanBoard({ board, pipeline, leads, fields, overrides, highlightId, ucFolded, onToggleFold, onOpen, onTask, onClearOpen, onMove, onEditColumn }: KanbanProps) {
  const [active, setActive] = useState<Lead | null>(null)
  const [limits, setLimits] = useState<Record<string, number>>({})
  const [order, setOrder] = useState<Record<string, string[]>>({})
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates, keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] } }),
  )

  const columns = useMemo(() => pipeline.stages.map((stage) => {
    const ids = stagesForColumn(stage.id)
    let items = leads.filter((l) => ids.includes(l.stageId))
    const manual = order[stage.id]
    if (manual) items = [...items].sort((a, b) => (manual.indexOf(a.id) + 1 || 1e6) - (manual.indexOf(b.id) + 1 || 1e6))
    return { stage, items }
  }), [pipeline, leads, order])

  const columnOfLead = (leadId: string) => columns.find((c) => c.items.some((l) => l.id === leadId))
  const onDragStart = (e: DragStartEvent) => setActive(leads.find((l) => l.id === e.active.id) ?? null)
  const onDragEnd = (e: DragEndEvent) => {
    setActive(null)
    const { active: a, over } = e
    if (!over) return
    const from = columnOfLead(String(a.id))
    const overId = String(over.id)
    const to = overId.startsWith('col:') ? columns.find((c) => c.stage.id === overId.slice(4)) : columnOfLead(overId)
    if (!from || !to) return
    if (from.stage.id !== to.stage.id) onMove(String(a.id), to.stage.id)
    else if (!overId.startsWith('col:') && overId !== a.id) {
      const ids = from.items.map((l) => l.id)
      setOrder((o) => ({ ...o, [from.stage.id]: arrayMove(ids, ids.indexOf(String(a.id)), ids.indexOf(overId)) }))
    }
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setActive(null)}>
      <div className="flex h-full min-h-0 gap-3 overflow-x-auto px-4 pb-3 sm:px-6" role="list" aria-label={`${pipeline.name} board`}>
        {columns.map(({ stage, items }) => {
          const o = overrides[stage.id]
          const limit = limits[stage.id] ?? PAGE
          const isUc = stage.showTotal === true
          const showTotal = isUc || board === 'dispo'
          const total = items.reduce((s, l) => s + ((isUc ? l.money.contractPrice : l.money.projFee) ?? 0), 0)
          return (
            <Column
              key={stage.id} stage={stage} items={items.map((l) => l.id)} total={total} name={o?.name ?? stage.name} color={o?.color ?? stage.color} showTotal={showTotal}
              fold={isUc && ucFolded} onFold={isUc ? onToggleFold : undefined} onEdit={(p) => onEditColumn(stage.id, p)}
              remaining={Math.max(0, items.length - limit)} loadMore={() => setLimits((l) => ({ ...l, [stage.id]: limit + PAGE }))}
            >
              {items.slice(0, limit).map((lead) => (
                <SortableCard key={lead.id} lead={lead} fields={fields} board={board} onOpen={onOpen} onTask={onTask} onClearOpen={onClearOpen} highlight={highlightId === lead.id} />
              ))}
            </Column>
          )
        })}
      </div>
      <DragOverlay>{active && <LeadCard lead={active} fields={fields} board={board} onOpen={() => undefined} onTask={() => undefined} onClearOpen={() => undefined} dragging />}</DragOverlay>
    </DndContext>
  )
}
