import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'

export function SopSearch({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value)
  useEffect(() => { const t = window.setTimeout(() => onChange(text), 200); return () => window.clearTimeout(t) }, [text, onChange])
  return <label className="relative block"><Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" aria-hidden /><input aria-label="Search SOPs" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search SOPs…" className="h-9 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-xs outline-none placeholder:text-muted-2 focus-visible:border-brand" /></label>
}
