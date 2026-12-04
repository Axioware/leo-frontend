import { Columns3 } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import type { DataColumn } from '@/components/data-table/DataTable'

interface Props<T> { columns: DataColumn<T>[]; visible: string[]; onChange: (v: string[]) => void; defaults: string[] }

export function ColumnPicker<T>({ columns, visible, onChange, defaults }: Props<T>) {
  const groups = [...new Set(columns.map((c) => c.group ?? 'Columns'))]
  const toggle = (id: string) => onChange(visible.includes(id) ? visible.filter((v) => v !== id) : [...visible, id])
  return (
    <Popover>
      <PopoverTrigger className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10" aria-label="Choose columns"><Columns3 className="size-3.5" aria-hidden />Columns<span className="rounded-full bg-brand/20 px-1.5 text-[10px] text-brand">{visible.length}</span></PopoverTrigger>
      <PopoverContent align="end" className="max-h-[70vh] w-64 gap-0 overflow-y-auto border border-line bg-surface p-2">
        <div className="flex items-center justify-between px-2 py-1"><span className="text-eyebrow">Show columns</span><button type="button" onClick={() => onChange(defaults)} className="text-[11px] text-brand">Reset</button></div>
        {groups.map((g) => (
          <div key={g} role="group" aria-label={g}>
            <p className="text-eyebrow px-2 pt-2 pb-1">{g}</p>
            {columns.filter((c) => (c.group ?? 'Columns') === g).map((c) => <label key={c.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-xs hover:bg-ink/5"><input type="checkbox" checked={visible.includes(c.id)} onChange={() => toggle(c.id)} className="accent-[var(--brand-strong)]" />{c.header}</label>)}
          </div>
        ))}
      </PopoverContent>
    </Popover>
  )
}
