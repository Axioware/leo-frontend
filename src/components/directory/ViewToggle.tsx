import { LayoutGrid, Table2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ViewToggle({ value, onChange }: { value: 'table' | 'cards'; onChange: (v: 'table' | 'cards') => void }) {
  return (
    <div role="radiogroup" aria-label="View" className="inline-flex rounded-lg border border-line bg-surface p-0.5">
      {([['table', Table2, 'Table view'], ['cards', LayoutGrid, 'Card view']] as const).map(([v, Icon, label]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} aria-label={label} onClick={() => onChange(v)} className={cn('flex size-8 items-center justify-center rounded-md', value === v ? 'bg-brand-strong text-white' : 'text-muted hover:text-ink')}><Icon className="size-4" aria-hidden /></button>
      ))}
    </div>
  )
}
