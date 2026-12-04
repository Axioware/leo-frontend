import { cn } from '@/lib/utils'

/** ▲ green / ▼ red pill. `pct` is a fraction (0.25 = 25%). */
export function DeltaBadge({ pct }: { pct: number }) {
  const up = pct >= 0
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold', up ? 'bg-success/15 text-success' : 'bg-danger/15 text-danger')}>
      {up ? '▲' : '▼'} {Math.abs(Math.round(pct * 100))}%
    </span>
  )
}
