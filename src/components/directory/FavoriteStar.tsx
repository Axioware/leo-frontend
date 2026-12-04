import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

export function FavoriteStar({ on, onToggle, name }: { on: boolean; onToggle: () => void; name: string }) {
  return <button type="button" aria-label={`${on ? 'Remove' : 'Add'} ${name} ${on ? 'from' : 'to'} favorites`} aria-pressed={on} onClick={(e) => { e.stopPropagation(); onToggle() }} className="rounded p-1 hover:bg-ink/10"><Star className={cn('size-3.5', on ? 'fill-amber-400 text-amber-400' : 'text-muted-2')} /></button>
}
