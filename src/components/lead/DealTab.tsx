import { useState } from 'react'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import { ContactsCard } from '@/components/lead/ContactsCard'
import { DealCard } from '@/components/lead/DealCard'
import { FilesCard } from '@/components/lead/FilesCard'
import { AdditionalDetailsCard, PipelineHistoryCard } from '@/components/lead/HistoryAdditional'
import { PropertyCard } from '@/components/lead/PropertyCard'
import { AttributionCard, TcChecklistCard } from '@/components/lead/TcAttribution'
import { useBoardPrefs } from '@/stores/boardPrefs.store'
import type { Lead } from '@/types/crm'

const defaultOrder = ['contacts', 'property', 'deal', 'tc', 'files', 'history', 'additional', 'attribution']

function Item({ id, reorder, children }: { id: string; reorder: boolean; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id, disabled: !reorder })
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className="relative">
      {reorder && <button type="button" aria-label={`Drag ${id} card`} className="absolute top-3 -left-7 z-10 cursor-grab text-muted" {...attributes} {...listeners}><GripVertical className="size-4" /></button>}
      {children}
    </div>
  )
}

export function DealTab({ lead }: { lead: Lead }) {
  const order = useBoardPrefs((s) => s.leadCardOrder)
  const setOrder = useBoardPrefs((s) => s.setLeadCardOrder)
  const [reorder, setReorder] = useState(false)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const hasTc = !!lead.ownerIds.tc || lead.tcChecklist.length > 0
  const ids = (order.length ? [...order.filter((o) => defaultOrder.includes(o)), ...defaultOrder.filter((d) => !order.includes(d))] : defaultOrder).filter((id) => id !== 'tc' || hasTc)
  const cards: Record<string, React.ReactNode> = {
    contacts: <ContactsCard lead={lead} />, property: <PropertyCard lead={lead} />, deal: <DealCard lead={lead} />, tc: <TcChecklistCard lead={lead} />,
    files: <FilesCard lead={lead} />, history: <PipelineHistoryCard lead={lead} />, additional: <AdditionalDetailsCard lead={lead} />, attribution: <AttributionCard lead={lead} />,
  }
  const onEnd = (e: DragEndEvent) => { if (e.over && e.active.id !== e.over.id) setOrder(arrayMove(ids, ids.indexOf(String(e.active.id)), ids.indexOf(String(e.over.id)))) }
  return (
    <div className="space-y-4">
      <div className="flex justify-end"><button type="button" onClick={() => setReorder((r) => !r)} aria-pressed={reorder} className="h-8 rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10">{reorder ? 'Done reordering' : 'Reorder cards'}</button></div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onEnd}>
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <div className={reorder ? 'space-y-4 pl-7' : 'space-y-4'}>{ids.map((id) => <Item key={id} id={id} reorder={reorder}>{cards[id]}</Item>)}</div>
        </SortableContext>
      </DndContext>
    </div>
  )
}
