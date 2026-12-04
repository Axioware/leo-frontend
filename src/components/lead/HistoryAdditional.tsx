import { useState } from 'react'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { format } from 'date-fns'
import { Check, ClipboardList, GripVertical, History } from 'lucide-react'
import { CollapsibleCard, linkBtn } from '@/components/lead/CollapsibleCard'
import { InlineValue } from '@/components/lead/InlineValue'
import { InfoPopover } from '@/components/management/InfoPopover'
import { NovationHistoryPopover } from '@/components/crm/money/NovationHistoryPopover'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { projProfit, totalCosts } from '@/lib/deal-math'
import { formatAge, formatMoney } from '@/lib/format'
import { demoNow } from '@/mocks/now'
import { useCrmStore } from '@/stores/crm.store'
import type { CustomFieldDef, Lead } from '@/types/crm'

export function PipelineHistoryCard({ lead }: { lead: Lead }) {
  const stageEvents = lead.timeline.filter((e) => e.kind === 'system' && e.category === 'stage').sort((a, b) => b.at - a.at)
  const proj = projProfit(lead.money.projFee, totalCosts(lead.expenses))
  return (
    <CollapsibleCard title="Pipeline History" icon={History} defaultOpen={false} subtitle={`${formatAge(demoNow() - lead.createdAt)} in pipeline`}>
      <ol className="space-y-3 border-l border-line pl-4">
        {stageEvents.map((e) => (
          <li key={e.id} className="relative text-xs"><span className="absolute -left-[25px] flex size-4 items-center justify-center rounded-full bg-success text-white"><Check className="size-3" aria-hidden /></span>
            {e.kind === 'system' && e.text.replace('The lead came in to ', '').replace(/\.$/, '')} <span className="text-muted">— {format(e.at, 'MMM d, yyyy · h:mm a')}</span>
            {e.kind === 'system' && e.text.includes('Under Contract') && lead.money.contractPrice && <span className="ml-2 font-medium text-success">{formatMoney(lead.money.contractPrice)}</span>}</li>
        ))}
        <li className="relative text-xs"><span className="absolute -left-[25px] size-4 rounded-full border border-line bg-surface" />Expected profit — {proj != null ? <span className="font-medium text-success">{formatMoney(proj)}</span> : <span className="text-muted">N/A</span>}</li>
      </ol>
    </CollapsibleCard>
  )
}

function SortableField({ id, children, reorder }: { id: string; children: React.ReactNode; reorder: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id, disabled: !reorder })
  return <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className="flex items-center gap-1">{reorder && <button type="button" aria-label="Drag to reorder" className="cursor-grab text-muted" {...attributes} {...listeners}><GripVertical className="size-3.5" /></button>}<div className="flex-1">{children}</div></div>
}

export function AdditionalDetailsCard({ lead }: { lead: Lead }) {
  const defs = useCrmStore((s) => s.fieldDefs)
  const sections = useCrmStore((s) => s.sections)
  const { updateField, addFieldDef, addSection, reorderFieldDefs, patchLead } = useCrmStore.getState()
  const [reorder, setReorder] = useState(false)
  const [dlg, setDlg] = useState<null | 'field' | 'section'>(null)
  const [name, setName] = useState('')
  const [type, setType] = useState<CustomFieldDef['type']>('text')
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const filled = defs.filter((d) => { const v = d.id === 'novationMao' ? lead.money.novationMao : d.id === 'askingPrice' ? lead.money.asking : lead.customFields[d.id]; return v != null && v !== '' }).length
  const get = (d: CustomFieldDef) => (d.id === 'novationMao' ? lead.money.novationMao : d.id === 'askingPrice' ? lead.money.asking : lead.customFields[d.id])
  const set = (d: CustomFieldDef, v: string | number | boolean | null) => {
    if (d.id === 'novationMao') { updateField(lead.id, 'money.novationMao', v); if (typeof v === 'number') patchLead(lead.id, (l) => ({ novationHistory: [...l.novationHistory, { value: v, at: demoNow() }] })) } else if (d.id === 'askingPrice') updateField(lead.id, 'money.asking', v)
    else updateField(lead.id, `customFields.${d.id}`, v)
  }
  const onEnd = (e: DragEndEvent) => { if (e.over && e.active.id !== e.over.id) { const ids = defs.map((d) => d.id); reorderFieldDefs(arrayMove(defs, ids.indexOf(String(e.active.id)), ids.indexOf(String(e.over.id)))) } }
  const close = () => { setDlg(null); setName(''); setType('text') }

  return (
    <CollapsibleCard title="Additional Details" icon={ClipboardList} subtitle={`${filled} of ${defs.length} filled`} right={<span className="flex gap-3"><button type="button" onClick={() => setReorder((r) => !r)} className={linkBtn}>{reorder ? 'Done' : 'Reorder'}</button></span>}>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onEnd}>
        <SortableContext items={defs.map((d) => d.id)} strategy={verticalListSortingStrategy}>
          {sections.map((sec) => (
            <div key={sec.id} className="mb-3">
              {sec.name && <h4 className="text-eyebrow mb-1 flex items-center"><span className="mr-2 inline-block size-2.5 rounded-sm" style={{ background: sec.marker ?? '#64748b' }} />{sec.name}</h4>}
              {defs.filter((d) => d.section === sec.id).map((d) => (
                <SortableField key={d.id} id={d.id} reorder={reorder}>
                  <div className="flex items-center justify-between border-b border-line py-1.5 text-xs"><span className="flex items-center gap-1.5 text-muted">{d.label}{d.info && <InfoPopover text={d.info} label={`About ${d.label}`} />}{d.id === 'novationMao' && <NovationHistoryPopover history={lead.novationHistory} />}</span>
                    <InlineValue type={d.type} label={d.label} options={d.options} value={get(d)} onSave={(v) => set(d, v)} /></div>
                </SortableField>
              ))}
            </div>
          ))}
        </SortableContext>
      </DndContext>
      <div className="flex gap-4 pt-1"><button type="button" className={linkBtn} onClick={() => setDlg('field')}>Add a field</button><button type="button" className={linkBtn} onClick={() => setDlg('section')}>Add a section</button></div>
      <Dialog open={dlg !== null} onOpenChange={(o) => !o && close()}>
        <DialogContent className="sm:max-w-sm">
          <DialogTitle>{dlg === 'section' ? 'Add a section' : 'Add a field'}</DialogTitle><DialogDescription>Applies to every lead (local demo).</DialogDescription>
          <input aria-label="Name" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} className="h-9 rounded-lg border border-line bg-paper px-3 text-xs" />
          {dlg === 'field' && <select aria-label="Field type" value={type} onChange={(e) => setType(e.target.value as CustomFieldDef['type'])} className="h-9 rounded-lg border border-line bg-paper px-2 text-xs">{['text', 'number', 'currency', 'date', 'select', 'yesno'].map((t) => <option key={t}>{t}</option>)}</select>}
          <div className="flex justify-end gap-2"><button type="button" onClick={close} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button>
            <button type="button" disabled={!name.trim()} onClick={() => { if (dlg === 'section') addSection(name.trim()); else addFieldDef({ label: name.trim(), type, section: 'main', options: type === 'select' ? ['Option 1', 'Option 2'] : undefined }); close() }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Add</button></div>
        </DialogContent>
      </Dialog>
    </CollapsibleCard>
  )
}
