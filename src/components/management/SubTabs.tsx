import { tabScrollRef } from '@/lib/tabScroll'
import { useRef, type KeyboardEvent } from 'react'
import { cn } from '@/lib/utils'

interface SubTabsProps<T extends string> {
  tabs: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  label: string
  variant?: 'underline' | 'pill'
}

export function SubTabs<T extends string>({ tabs, value, onChange, label, variant = 'underline' }: SubTabsProps<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const onKey = (e: KeyboardEvent, i: number) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const n = (i + step + tabs.length) % tabs.length
    onChange(tabs[n].value)
    refs.current[n]?.focus()
  }
  return (
    <div ref={tabScrollRef} role="tablist" aria-label={label} className={cn('flex flex-wrap gap-1', variant === 'underline' && 'border-b border-line')}>
      {tabs.map((t, i) => {
        const active = t.value === value
        return (
          <button
            key={t.value} ref={(el) => { refs.current[i] = el }} role="tab" type="button" aria-selected={active} tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.value)} onKeyDown={(e) => onKey(e, i)}
            className={cn(
              'text-xs font-medium transition-colors',
              variant === 'underline' ? cn('-mb-px border-b-2 px-3 py-2', active ? 'border-brand text-ink' : 'border-transparent text-muted hover:text-ink') : cn('rounded-full px-3 py-1.5', active ? 'bg-brand/15 text-brand' : 'text-muted hover:bg-ink/5 hover:text-ink'),
            )}
          >
            {t.label}
          </button>
        )
      })}
    </div>
  )
}
