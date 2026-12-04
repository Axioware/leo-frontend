import { useState } from 'react'
import { Pencil } from 'lucide-react'
import type { ZodType } from 'zod'

interface Props { value: string; onSave: (v: string) => void; schema?: ZodType<string>; label: string; options?: { value: string; label: string }[]; render?: React.ReactNode }

/** Click-to-edit cell. Enter/blur saves (validated), Esc cancels. */
export function ContactInlineCell({ value, onSave, schema, label, options, render }: Props) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const [error, setError] = useState<string | null>(null)
  const commit = (raw: string) => {
    const r = schema?.safeParse(raw)
    if (r && !r.success) { setError(r.error.issues[0]?.message ?? 'Invalid'); return }
    setError(null); setEditing(false)
    if (raw !== value) onSave(raw)
  }
  if (editing) {
    return options ? (
      <select autoFocus aria-label={label} defaultValue={value} onChange={(e) => commit(e.target.value)} onBlur={() => setEditing(false)} className="h-7 rounded-md border border-brand bg-paper px-1 text-xs">{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
    ) : (
      <span><input autoFocus aria-label={label} value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={() => commit(draft)} onKeyDown={(e) => { if (e.key === 'Enter') commit(draft); if (e.key === 'Escape') { setEditing(false); setError(null) } }} className="h-7 w-40 rounded-md border border-brand bg-paper px-2 text-xs" />{error && <span role="alert" className="block text-[10px] text-danger">{error}</span>}</span>
    )
  }
  return (
    <button type="button" title="Click to edit" aria-label={`Edit ${label}`} onClick={(e) => { e.stopPropagation(); setDraft(value); setEditing(true) }} className="group/cell inline-flex items-center gap-1 text-left hover:text-brand">
      {render ?? (value || <span className="text-muted-2">—</span>)}<Pencil className="size-2.5 opacity-0 group-hover/cell:opacity-60" aria-hidden />
    </button>
  )
}
