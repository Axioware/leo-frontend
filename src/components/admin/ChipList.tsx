import { X } from 'lucide-react'

export function ChipList({ items, onRemove, empty }: { items: string[]; onRemove?: (i: string) => void; empty?: string }) {
  if (items.length === 0 && empty) return <span className="text-xs text-muted">{empty}</span>
  return <span className="flex flex-wrap gap-1.5">{items.map((i) => <span key={i} className="inline-flex items-center gap-1 rounded-full bg-ink/10 px-2 py-0.5 text-[11px]">{i}{onRemove && <button type="button" aria-label={`Remove ${i}`} onClick={() => onRemove(i)}><X className="size-3" /></button>}</span>)}</span>
}
