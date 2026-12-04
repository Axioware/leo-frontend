import { format } from 'date-fns'

export function DateSeparator({ at }: { at: number }) {
  const label = format(at, 'EEE, MMM d').toUpperCase()
  return (
    <div role="separator" aria-label={label} className="sticky top-0 z-10 flex items-center gap-3 py-2">
      <span className="h-px flex-1 bg-line" /><span className="rounded-full bg-paper px-2 text-[10px] font-semibold tracking-widest text-muted">{label}</span><span className="h-px flex-1 bg-line" />
    </div>
  )
}
