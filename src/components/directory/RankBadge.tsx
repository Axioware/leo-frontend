import { cn } from '@/lib/utils'

const tone = ['', 'bg-ink/10 text-muted', 'bg-ink/10 text-muted', 'bg-sky-500/20 text-sky-300', 'bg-emerald-500/20 text-emerald-300', 'bg-gold/30 text-amber-300']

/** Small numeric rank pill (1 = lowest, 5 = best). */
export function RankBadge({ rank }: { rank: number }) {
  return <span aria-label={`Rank ${rank}`} className={cn('inline-flex size-6 items-center justify-center rounded-full text-[11px] font-bold tabular-nums', tone[Math.min(5, Math.max(1, rank))])}>{rank}</span>
}
