import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Fragment } from 'react'
import { DripStepCard, newAction } from '@/components/automations/DripStepCard'
import type { DripStep } from '@/types/admin'

const blankStep = (): DripStep => ({ id: `s_${Math.random().toString(36).slice(2, 7)}`, delayValue: 1, delayUnit: 'days', actions: [newAction()] })

export function DripStepList({ steps, onChange }: { steps: DripStep[]; onChange: (s: DripStep[]) => void }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const insert = (i: number) => onChange([...steps.slice(0, i), blankStep(), ...steps.slice(i)])
  const onEnd = (e: DragEndEvent) => { if (e.over && e.active.id !== e.over.id) onChange(arrayMove(steps, steps.findIndex((s) => s.id === e.active.id), steps.findIndex((s) => s.id === e.over!.id))) }
  const divider = (i: number) => <button type="button" onClick={() => insert(i)} className="flex w-full items-center gap-2 py-1 text-[11px] text-muted hover:text-brand"><span className="h-px flex-1 bg-line" />Insert step here<span className="h-px flex-1 bg-line" /></button>
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onEnd}>
      <SortableContext items={steps.map((s) => s.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-1">
          {steps.map((s, i) => <Fragment key={s.id}>{divider(i)}<DripStepCard step={s} index={i} canRemove={steps.length > 1} onChange={(next) => onChange(steps.map((x) => (x.id === s.id ? next : x)))} onRemove={() => onChange(steps.filter((x) => x.id !== s.id))} /></Fragment>)}
          {divider(steps.length)}
        </div>
      </SortableContext>
    </DndContext>
  )
}
