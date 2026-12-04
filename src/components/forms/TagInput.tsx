import { X } from 'lucide-react'
import { useState } from 'react'

export const MAX_TAGS = 20
export const MAX_TAG_LEN = 40

/** Comma-separated tags. Enforces 20 tags of 40 characters. */
export function TagInput({ value, onChange, placeholder }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [text, setText] = useState('')
  const commit = (raw: string) => {
    const parts = raw.split(',').map((t) => t.trim().slice(0, MAX_TAG_LEN)).filter(Boolean)
    if (parts.length) onChange([...new Set([...value, ...parts])].slice(0, MAX_TAGS))
    setText('')
  }
  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-line bg-paper p-1.5">
      {value.map((t) => <span key={t} className="inline-flex items-center gap-1 rounded bg-brand/15 px-1.5 py-0.5 text-[11px] text-brand">{t}<button type="button" aria-label={`Remove tag ${t}`} onClick={() => onChange(value.filter((x) => x !== t))}><X className="size-3" /></button></span>)}
      <input
        aria-label="Tags" value={text} placeholder={value.length ? '' : placeholder} disabled={value.length >= MAX_TAGS}
        onChange={(e) => (e.target.value.includes(',') ? commit(e.target.value) : setText(e.target.value))} onBlur={() => commit(text)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(text) } else if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1)) }}
        className="h-6 min-w-24 flex-1 bg-transparent px-1 text-xs outline-none"
      />
    </div>
  )
}
