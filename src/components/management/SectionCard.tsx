import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Card } from '@/components/ui-shared/Card'
import { cn } from '@/lib/utils'

interface SectionCardProps {
  title: string
  icon?: LucideIcon
  description?: string
  actions?: ReactNode
  children: ReactNode
  className?: string
  /** Render the title as a small tracked eyebrow (Activity page style). */
  eyebrow?: boolean
  bodyClassName?: string
}

export function SectionCard({ title, icon: Icon, description, actions, children, className, eyebrow, bodyClassName }: SectionCardProps) {
  return (
    <Card className={cn('p-0', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div className="flex min-w-0 items-start gap-3">
          {Icon && <Icon className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />}
          <div className="min-w-0">
            <h2 className={eyebrow ? 'text-eyebrow' : 'text-sm font-semibold'}>{title}</h2>
            {description && <p className="mt-0.5 text-[11px] text-muted">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <div className={cn('p-5', bodyClassName)}>{children}</div>
    </Card>
  )
}
