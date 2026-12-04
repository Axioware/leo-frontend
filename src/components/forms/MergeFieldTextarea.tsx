import { useRef } from 'react'
import { MergeFieldPicker } from '@/components/comms/MergeFieldPicker'
import { useTokenPicker, type PickerItem } from '@/components/comms/useTokenPicker'

interface Props { value: string; onChange: (v: string) => void; items: string[]; label: string; rows?: number; single?: boolean; className?: string; /** How a picked field is inserted; defaults to {field}. */ format?: (f: string) => string }

/** Input/textarea with the Stage 4 "{" picker. Inserts `{field}` tokens. */
export function MergeFieldTextarea({ value, onChange, items, label, rows = 1, single, className, format }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const list: PickerItem[] = items.map((f) => ({ id: f, label: format ? format(f) : `{${f}}`, insert: format ? format(f) : `{${f}}` }))
  const picker = useTokenPicker({ text: value, setText: onChange, trigger: '{', items: list })
  return (
    <div className="relative">
      <textarea
        ref={ref} aria-label={label} rows={rows} value={value} onChange={(e) => onChange(single ? e.target.value.replace(/\n/g, ' ') : e.target.value)}
        onKeyDown={(e) => { if (picker.onKeyDown(e)) return; if (single && e.key === 'Enter') e.preventDefault() }}
        className={className ?? 'w-full resize-none rounded-lg border border-line bg-paper px-3 py-2 text-xs outline-none focus-visible:border-brand'}
      />
      {picker.open && <MergeFieldPicker items={picker.items} active={picker.active} onPick={picker.pick} label="Fields" />}
    </div>
  )
}
