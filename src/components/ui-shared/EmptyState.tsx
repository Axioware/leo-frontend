import type { LucideIcon } from 'lucide-react'

interface EmptyStateProps {
  icon?: LucideIcon
  title: string
  description?: string
}

export function EmptyState({ icon: Icon, title, description }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
      {Icon && <Icon className="size-8 text-muted-2" aria-hidden />}
      <p className="text-sm font-medium text-ink">{title}</p>
      {description && <p className="text-xs text-muted">{description}</p>}
    </div>
  )
}
