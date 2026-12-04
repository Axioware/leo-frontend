import type { ReactNode } from 'react'
import { Trash2 } from 'lucide-react'

export function StepCard({ title, onRemove, handle, children }: { title: string; onRemove?: () => void; handle?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-surface">
      <header className="flex items-center gap-2 border-b border-line px-3 py-2">{handle}<h3 className="flex-1 text-xs font-semibold">{title}</h3>
        {onRemove && <button type="button" aria-label={`Remove ${title}`} onClick={onRemove} className="rounded p-1 text-muted-2 hover:text-danger"><Trash2 className="size-3.5" /></button>}</header>
      <div className="space-y-3 p-3">{children}</div>
    </section>
  )
}
