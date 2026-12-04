import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, horizontalListSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ChevronLeft, ChevronRight, GripVertical } from 'lucide-react'
import { Fragment } from 'react'
import { PersonAvatar } from '@/components/management/PersonAvatar'
import { personName } from '@/mocks/management/people'
import { rotations } from '@/mocks/management/rotation'
import { useManagementStore } from '@/stores/management.store'
import { cn } from '@/lib/utils'

function Chip({ id, index, count, onMove }: { id: string; index: number; count: number; onMove: (from: number, to: number) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  const name = personName(id)
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={cn('flex items-center gap-1.5 rounded-full border border-line bg-paper/60 py-1 pr-1.5 pl-1', isDragging && 'z-10 border-brand shadow-lg')}>
      <button type="button" aria-label={`Drag ${name} to reorder`} className="cursor-grab touch-none rounded p-0.5 text-muted hover:text-ink active:cursor-grabbing" {...attributes} {...listeners}><GripVertical className="size-3.5" aria-hidden /></button>
      <PersonAvatar id={id} size={22} />
      <span className="text-xs underline decoration-muted-2 underline-offset-2">{name}</span>
      <button type="button" aria-label={`Move ${name} earlier`} disabled={index === 0} onClick={() => onMove(index, index - 1)} className="rounded p-0.5 text-muted hover:text-ink disabled:opacity-30"><ChevronLeft className="size-3.5" aria-hidden /></button>
      <button type="button" aria-label={`Move ${name} later`} disabled={index === count - 1} onClick={() => onMove(index, index + 1)} className="rounded p-0.5 text-muted hover:text-ink disabled:opacity-30"><ChevronRight className="size-3.5" aria-hidden /></button>
    </div>
  )
}

export function useRotationOrders() {
  const stored = useManagementStore((s) => s.rotationOrder)
  return Object.fromEntries(rotations.map((r) => [r.id, stored[r.id] ?? r.defaultOrder])) as Record<string, string[]>
}

export function RotationList() {
  const orders = useRotationOrders()
  const setOrder = useManagementStore((s) => s.setRotationOrder)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))

  return (
    <div className="space-y-5">
      {rotations.map((r) => {
        const order = orders[r.id]
        const move = (from: number, to: number) => setOrder(r.id, arrayMove(order, from, to))
        const onDragEnd = (e: DragEndEvent) => {
          if (e.over && e.active.id !== e.over.id) move(order.indexOf(String(e.active.id)), order.indexOf(String(e.over.id)))
        }
        return (
          <div key={r.id} className="space-y-2">
            <div className="flex items-center gap-2 text-xs"><span className="font-medium">{r.name}</span><span className="text-muted">{r.kind}</span>{r.smart && <span className="rounded-full bg-brand/15 px-2 py-0.5 text-[10px] font-semibold text-brand">smart</span>}</div>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={order} strategy={horizontalListSortingStrategy}>
                <div className="flex flex-wrap items-center gap-2">
                  {order.map((id, i) => (
                    <Fragment key={id}>
                      <Chip id={id} index={i} count={order.length} onMove={move} />
                      {i < order.length - 1 && <span className="text-[11px] text-muted-2">then</span>}
                    </Fragment>
                  ))}
                </div>
              </SortableContext>
            </DndContext>
            <p className="text-[11px] text-muted">{r.name}: {order.map((id) => personName(id)).join(', then ')}</p>
          </div>
        )
      })}
    </div>
  )
}
