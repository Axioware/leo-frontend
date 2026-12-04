import { personById } from '@/mocks/management/people'
import { cn } from '@/lib/utils'

export function PersonAvatar({ id, size = 24, className }: { id: string | null; size?: number; className?: string }) {
  const p = personById(id)
  if (!p) {
    return <span aria-hidden className={cn('inline-block rounded-full border border-dashed border-muted-2', className)} style={{ width: size, height: size }} />
  }
  return (
    <span aria-hidden className={cn('inline-flex shrink-0 items-center justify-center rounded-full text-[10px] font-bold', p.tint, className)} style={{ width: size, height: size }}>
      {p.initials}
    </span>
  )
}
