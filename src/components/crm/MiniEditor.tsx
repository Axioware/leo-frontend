import { useRef, useState } from 'react'
import { Bold, Braces, Italic, Underline } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { mergeValues } from '@/mocks/crm/templates'
import { cn } from '@/lib/utils'

/** Lightweight editor: a textarea with markdown-style B / I / U wrapping and a merge-value picker. */
export function MiniEditor({ value, onChange, placeholder, className, rows = 3 }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string; rows?: number }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const [open, setOpen] = useState(false)
  const wrap = (before: string, after = before) => {
    const el = ref.current
    if (!el) return
    const { selectionStart: s, selectionEnd: e } = el
    onChange(`${value.slice(0, s)}${before}${value.slice(s, e)}${after}${value.slice(e)}`)
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + before.length, e + before.length) })
  }
  const insert = (text: string) => {
    const el = ref.current
    const s = el?.selectionStart ?? value.length
    onChange(`${value.slice(0, s)}${text}${value.slice(s)}`)
    setOpen(false)
  }
  const btn = 'rounded p-1 text-muted hover:bg-ink/10 hover:text-ink'
  return (
    <div className={cn('rounded-lg border border-line bg-paper', className)}>
      <div className="flex items-center gap-0.5 border-b border-line px-1.5 py-1">
        <button type="button" aria-label="Bold" onClick={() => wrap('**')} className={btn}><Bold className="size-3.5" /></button>
        <button type="button" aria-label="Italic" onClick={() => wrap('_')} className={btn}><Italic className="size-3.5" /></button>
        <button type="button" aria-label="Underline" onClick={() => wrap('<u>', '</u>')} className={btn}><Underline className="size-3.5" /></button>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger aria-label="Insert a value" className={btn}><Braces className="size-3.5" /></PopoverTrigger>
          <PopoverContent align="start" className="w-48 gap-0 border border-line bg-surface p-1">
            {mergeValues.map((m) => <button key={m} type="button" onClick={() => insert(m)} className="rounded px-2 py-1.5 text-left text-xs hover:bg-ink/5">{m}</button>)}
          </PopoverContent>
        </Popover>
      </div>
      <textarea ref={ref} value={value} rows={rows} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder ?? 'Text'} className="w-full resize-y bg-transparent p-2.5 text-xs outline-none placeholder:text-muted-2" />
    </div>
  )
}
