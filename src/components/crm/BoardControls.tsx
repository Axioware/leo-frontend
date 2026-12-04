import { tabScrollRef } from '@/lib/tabScroll'
import { useState } from 'react'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, horizontalListSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowUpDown, Bookmark, GripVertical, LayoutGrid, Pin, Table2, Trash2, Users } from 'lucide-react'
import { DateRangeSelect } from '@/components/management/DateRangeSelect'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import type { BoardFilters, SavedFilter } from '@/types/crm'
import type { RangeValue } from '@/lib/date-ranges'

export const pillTrigger = 'inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10 focus-visible:outline-1 focus-visible:outline-brand'

function SortableTab({ id, name, count, active, onSelect }: { id: string; name: string; count: number; active: boolean; onSelect: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id })
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className="group/tab relative shrink-0">
      <button type="button" aria-label="Drag to reorder the boards" {...attributes} {...listeners} className="absolute top-1/2 -left-1 z-10 -translate-y-1/2 cursor-grab text-muted opacity-0 group-hover/tab:opacity-100 focus-visible:opacity-100"><GripVertical className="size-3" aria-hidden /></button>
      <button
        type="button" role="tab" aria-selected={active} onClick={onSelect}
        className={cn('flex h-9 items-center gap-2 rounded-full border px-4 text-xs font-medium transition-colors', active ? 'border-brand/50 bg-gradient-to-b from-brand-strong/40 to-brand-strong/20 text-white' : 'border-transparent text-muted hover:text-ink')}
      >
        {name}<span className={cn('rounded-full px-1.5 text-[10px]', active ? 'bg-white/15' : 'bg-ink/10')}>{count.toLocaleString()}</span>
      </button>
    </div>
  )
}

export function PipelineTabs({ tabs, active, onSelect, onReorder }: { tabs: { id: string; name: string; count: number }[]; active: string; onSelect: (id: string) => void; onReorder: (ids: string[]) => void }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const ids = tabs.map((t) => t.id)
  const onEnd = (e: DragEndEvent) => { if (e.over && e.active.id !== e.over.id) onReorder(arrayMove(ids, ids.indexOf(String(e.active.id)), ids.indexOf(String(e.over.id)))) }
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onEnd}>
      <SortableContext items={ids} strategy={horizontalListSortingStrategy}>
        <div ref={tabScrollRef} role="tablist" aria-label="Pipelines" className="flex items-center gap-1.5 overflow-x-auto pl-2">
          {tabs.map((t) => <SortableTab key={t.id} id={t.id} name={t.name} count={t.count} active={t.id === active} onSelect={() => onSelect(t.id)} />)}
        </div>
      </SortableContext>
    </DndContext>
  )
}

export function ViewToggle({ value, onChange }: { value: 'board' | 'table'; onChange: (v: 'board' | 'table') => void }) {
  return (
    <div role="radiogroup" aria-label="View" className="inline-flex rounded-lg border border-line bg-surface p-0.5">
      {([['board', LayoutGrid, 'Board view'], ['table', Table2, 'Table view']] as const).map(([v, Icon, label]) => (
        <Tooltip key={v}>
          <TooltipTrigger render={<button type="button" role="radio" aria-checked={value === v} aria-label={label} onClick={() => onChange(v)} className={cn('flex size-8 items-center justify-center rounded-md', value === v ? 'bg-brand-strong text-white' : 'text-muted hover:text-ink')}><Icon className="size-4" aria-hidden /></button>} />
          <TooltipContent side="bottom">{label}</TooltipContent>
        </Tooltip>
      ))}
    </div>
  )
}

interface PinMenuProps<T extends string> { label: string; options: { id: T; label: string }[]; value: T; pinned: T | null; onChange: (v: T) => void; onPin: (v: T | null) => void; icon: typeof ArrowUpDown }

export function PinMenu<T extends string>({ label, options, value, pinned, onChange, onPin, icon: Icon }: PinMenuProps<T>) {
  return (
    <Popover>
      <PopoverTrigger className={pillTrigger} aria-label={label}><Icon className="size-3.5 text-muted" aria-hidden />{options.find((o) => o.id === value)?.label ?? label}</PopoverTrigger>
      <PopoverContent align="end" className="w-64 gap-1 border border-line bg-surface p-1.5">
        {options.map((o) => (
          <div key={o.id} className={cn('flex items-center rounded-md', value === o.id && 'bg-brand/10')}>
            <button type="button" onClick={() => onChange(o.id)} aria-pressed={value === o.id} className="flex-1 px-2 py-1.5 text-left text-xs">{o.label}</button>
            <button type="button" aria-label={`Pin ${o.label}`} aria-pressed={pinned === o.id} onClick={() => onPin(pinned === o.id ? null : o.id)} className={cn('rounded p-1.5', pinned === o.id ? 'text-brand' : 'text-muted-2 hover:text-ink')}><Pin className="size-3.5" aria-hidden /></button>
          </div>
        ))}
        <p className="px-2 pt-1 pb-1.5 text-[10px] leading-snug text-muted-2">Pin an order and this board opens on it for you. Nobody else's board moves. Choosing another order lets the pin go.</p>
      </PopoverContent>
    </Popover>
  )
}

export function SavedFiltersMenu({ saved, board, onApply, onSave, onDelete }: { saved: SavedFilter[]; board: 'acq' | 'dispo'; onApply: (f: BoardFilters) => void; onSave: (name: string, shared: boolean) => void; onDelete: (id: string) => void }) {
  const [dlg, setDlg] = useState(false)
  const [name, setName] = useState('')
  const [shared, setShared] = useState(false)
  const mine = saved.filter((s) => s.board === board)
  return (
    <>
      <Popover>
        <PopoverTrigger className={pillTrigger}><Bookmark className="size-3.5 text-muted" aria-hidden />Filter by</PopoverTrigger>
        <PopoverContent align="start" className="w-64 gap-1 border border-line bg-surface p-1.5">
          <p className="text-eyebrow px-2 py-1">My filters</p>
          {mine.length === 0 && <p className="px-2 py-1 text-[11px] text-muted">No saved filters yet.</p>}
          {mine.map((s) => (
            <div key={s.id} className="flex items-center rounded-md hover:bg-ink/5">
              <button type="button" onClick={() => onApply(s.filters)} className="flex flex-1 items-center gap-2 px-2 py-1.5 text-left text-xs">{s.name}{s.shared && <Users className="size-3 text-muted" aria-label="Shared with the team" />}</button>
              <button type="button" aria-label={`Delete ${s.name}`} onClick={() => onDelete(s.id)} className="rounded p-1.5 text-muted-2 hover:text-danger"><Trash2 className="size-3.5" aria-hidden /></button>
            </div>
          ))}
          <button type="button" onClick={() => setDlg(true)} className="rounded-md px-2 py-1.5 text-left text-xs text-brand hover:bg-ink/5">+ New filter</button>
        </PopoverContent>
      </Popover>
      <Dialog open={dlg} onOpenChange={setDlg}>
        <DialogContent className="sm:max-w-sm">
          <DialogTitle>Save this filter</DialogTitle>
          <DialogDescription>Saves the filters currently applied to this board.</DialogDescription>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Filter name" aria-label="Filter name" className="h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs" />
          <label className="flex items-center justify-between text-xs">Share with the team<input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} className="size-4 accent-[var(--brand-strong)]" /></label>
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setDlg(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button>
            <button type="button" disabled={!name.trim()} onClick={() => { onSave(name.trim(), shared); setName(''); setShared(false); setDlg(false) }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Save filter</button></div>
        </DialogContent>
      </Dialog>
    </>
  )
}

export function CreatedFilter({ value, onChange }: { value: BoardFilters['created']; onChange: (v: BoardFilters['created']) => void }) {
  const rv: RangeValue = (value as RangeValue | null) ?? { preset: 'last-30' }
  return (
    <Popover>
      <PopoverTrigger className={cn(pillTrigger, value && 'border-brand/50 bg-brand/10 text-brand')}>Date lead created{value && <span className="size-1.5 rounded-full bg-brand" />}</PopoverTrigger>
      <PopoverContent align="start" className="w-auto gap-2 border border-line bg-surface p-3">
        <DateRangeSelect value={rv} onChange={(v) => onChange(v)} label="Date lead created" />
        <button type="button" onClick={() => onChange(null)} disabled={!value} className="text-left text-xs text-brand disabled:text-muted-2">Clear</button>
      </PopoverContent>
    </Popover>
  )
}
