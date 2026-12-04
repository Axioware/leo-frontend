import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export function EmptyState({ icon: Icon, title, description, children }: { icon?: LucideIcon; title: string; description?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
      {Icon && <Icon className="size-8 text-muted-2" aria-hidden />}
      <p className="text-sm font-medium">{title}</p>{description && <p className="max-w-sm text-xs text-muted">{description}</p>}{children}
    </div>
  )
}
