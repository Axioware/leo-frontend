import { cn } from '@/lib/utils'

interface ProgressBarProps {
  value: number
  max: number
  /** Position of the pace marker, in the same units as `value`. */
  pace?: number
  className?: string
  barClassName?: string
  label?: string
}

export function ProgressBar({ value, max, pace, className, barClassName, label }: ProgressBarProps) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  const paceLeft = pace != null && max > 0 ? Math.min(100, (pace / max) * 100) : null
  return (
    <div
      role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)}
      className={cn('relative h-1.5 w-full rounded-full bg-ink/10', className)}
    >
      <div className={cn('h-full rounded-full bg-brand', barClassName)} style={{ width: `${pct}%` }} />
      {paceLeft != null && <span aria-hidden className="absolute top-[-3px] h-3 w-0.5 rounded bg-ink/70" style={{ left: `${paceLeft}%` }} />}
    </div>
  )
}
