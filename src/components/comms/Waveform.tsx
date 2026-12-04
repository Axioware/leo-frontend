import { cn } from '@/lib/utils'

const heights = [30, 60, 40, 80, 55, 90, 45, 70, 35, 85, 50, 65, 25, 75, 45, 60, 30, 70, 40, 55]

/** Fake waveform; animates only when motion is allowed. */
export function Waveform({ playing = false, className }: { playing?: boolean; className?: string }) {
  return (
    <div aria-hidden className={cn('flex h-6 items-center gap-0.5', className)}>
      {heights.map((h, i) => <span key={i} className={cn('w-1 rounded-full bg-brand/70', playing && 'motion-safe:animate-pulse')} style={{ height: `${h}%`, animationDelay: `${i * 60}ms` }} />)}
    </div>
  )
}
