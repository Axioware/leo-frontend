import { cn } from '@/lib/utils'

const medal: Record<number, string> = {
  1: 'bg-[#b8842a] text-[#2b1d05] shadow-[0_0_12px_-2px_rgba(184,132,42,0.7)]',
  2: 'bg-[#aeb4c0] text-[#1b1e25]',
  3: 'bg-[#a8683a] text-[#2a1507]',
}

export function RankBadge({ rank }: { rank: number }) {
  if (rank > 3) return <span className="inline-flex size-9 items-center justify-center font-numerals !text-[16px] text-muted">#{rank}</span>
  return (
    <span aria-label={`Rank ${rank}`} className={cn('inline-flex size-9 items-center justify-center rounded-full font-numerals !text-[20px]', medal[rank])}>
      {rank}
    </span>
  )
}
