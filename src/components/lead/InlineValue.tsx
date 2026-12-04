import { useState } from 'react'
import { format } from 'date-fns'
import { CurrencyInput } from '@/components/crm/CurrencyInput'
import { formatMoney } from '@/lib/format'

export type InlineType = 'text' | 'number' | 'currency' | 'date' | 'select' | 'yesno'
type V = string | number | boolean | null | undefined

interface InlineValueProps { type: InlineType; value: V; label: string; options?: string[]; onSave: (v: string | number | boolean | null) => void }

const show = (type: InlineType, v: V) => {
  if (v == null || v === '') return null
  if (type === 'currency') return formatMoney(Number(v))
  if (type === 'yesno') return v ? 'Yes' : 'No'
  if (type === 'date') return /^\d+$/.test(String(v)) ? format(Number(v), 'MMM d, yyyy') : String(v)
  return String(v)
}

/** A value that reads "Add" when empty and edits inline (Enter saves, Esc cancels). */
export function InlineValue({ type, value, label, options, onSave }: InlineValueProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const text = show(type, value)
  const cls = 'h-7 w-40 rounded-md border border-line bg-paper px-2 text-xs'
  const start = () => { setDraft(value == null ? '' : String(value)); setEditing(true) }
  const commit = (raw: string) => {
    setEditing(false)
    if (raw === '') return onSave(null)
    if (type === 'number' || type === 'currency') return onSave(Number(raw.replace(/[^\d.]/g, '')))
    if (type === 'yesno') return onSave(raw === 'yes')
    onSave(raw)
  }
  if (!editing) {
    return (
      <span className="inline-flex items-center gap-2">
        {text ? <button type="button" onClick={start} aria-label={`Edit ${label}`} className="text-xs hover:underline">{text}</button> : <button type="button" onClick={start} className="text-xs text-brand hover:underline" aria-label={`Add ${label}`}>Add</button>}
      </span>
    )
  }
  if (type === 'select' || type === 'yesno') {
    const opts = type === 'yesno' ? ['yes', 'no'] : options ?? []
    return <select autoFocus aria-label={label} defaultValue={value == null ? '' : type === 'yesno' ? (value ? 'yes' : 'no') : String(value)} onChange={(e) => commit(e.target.value)} onBlur={() => setEditing(false)} className={cls}><option value="">—</option>{opts.map((o) => <option key={o} value={o}>{type === 'yesno' ? (o === 'yes' ? 'Yes' : 'No') : o}</option>)}</select>
  }
  if (type === 'currency') return <span className="w-36"><CurrencyInput label={label} value={draft ? Number(draft.replace(/\D/g, '')) : null} onChange={(v) => setDraft(v == null ? '' : String(v))} /><button type="button" onClick={() => commit(draft)} className="mt-1 text-[10px] text-brand">Save</button></span>
  return <input autoFocus aria-label={label} type={type === 'date' ? 'date' : type === 'number' ? 'number' : 'text'} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') commit(draft); if (e.key === 'Escape') setEditing(false) }} onBlur={() => commit(draft)} className={cls} />
}
