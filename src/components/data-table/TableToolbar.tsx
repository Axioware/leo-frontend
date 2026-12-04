import { useEffect, useState, type ReactNode } from 'react'
import { Search } from 'lucide-react'

interface Props { search: string; onSearch: (s: string) => void; placeholder: string; children?: ReactNode; actions?: ReactNode }

/** Debounced search + dashed chip buttons (children) + right-side actions. */
export function TableToolbar({ search, onSearch, placeholder, children, actions }: Props) {
  const [text, setText] = useState(search)
  useEffect(() => { const t = window.setTimeout(() => onSearch(text), 200); return () => window.clearTimeout(t) }, [text, onSearch])
  useEffect(() => { setText(search) }, [search])
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="relative block w-full sm:w-72"><Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" aria-hidden />
        <input aria-label={placeholder} value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} className="h-9 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-xs outline-none placeholder:text-muted-2 focus-visible:border-brand" /></label>
      {children}
      {actions && <div className="ml-auto flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
