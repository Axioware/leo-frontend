import { cn } from '@/lib/utils'
import type { PickerItem } from '@/components/comms/useTokenPicker'

/** Floating listbox shared by the "{" merge-field picker and the "/" template picker. */
export function TokenListbox({ items, active, onPick, label }: { items: PickerItem[]; active: number; onPick: (i: PickerItem) => void; label: string }) {
  return (
    <div role="listbox" aria-label={label} className="absolute bottom-full left-0 z-30 mb-1 max-h-56 w-72 overflow-y-auto rounded-lg border border-line bg-surface p-1 shadow-lg">
      {items.map((it, i) => (
        <button key={it.id} type="button" role="option" aria-selected={i === active} onMouseDown={(e) => e.preventDefault()} onClick={() => onPick(it)} className={cn('flex w-full flex-col rounded-md px-2 py-1.5 text-left text-xs', i === active ? 'bg-brand/15' : 'hover:bg-ink/5')}>
          <span className="font-mono text-[11px]">{it.label}</span>{it.sub && <span className="truncate text-[10px] text-muted">{it.sub}</span>}
        </button>
      ))}
    </div>
  )
}

export { TokenListbox as MergeFieldPicker }
