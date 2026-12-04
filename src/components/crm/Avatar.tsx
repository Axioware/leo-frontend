import { initialsOf } from '@/lib/crm'
import { personById } from '@/mocks/management/people'
import { cn } from '@/lib/utils'

const tints = ['bg-sky-500/20 text-sky-300', 'bg-violet-500/20 text-violet-300', 'bg-amber-500/20 text-amber-300', 'bg-rose-500/20 text-rose-300', 'bg-teal-500/20 text-teal-300', 'bg-emerald-500/20 text-emerald-300']
const tintFor = (s: string) => tints[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % tints.length]

/** Initials circle; pass a person id (team) or a plain name (contacts). */
export function Avatar({ id, name, size = 22, className }: { id?: string | null; name?: string; size?: number; className?: string }) {
  const p = personById(id)
  const label = p?.name ?? name ?? ''
  return (
    <span
      aria-hidden title={label}
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-bold', p?.tint ?? tintFor(label), className)}
      style={{ width: size, height: size, fontSize: Math.max(8, size * 0.4) }}
    >
      {p?.initials ?? initialsOf(label)}
    </span>
  )
}
