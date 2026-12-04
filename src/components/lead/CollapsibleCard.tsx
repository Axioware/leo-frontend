import { useState, type ReactNode } from 'react'
import { ChevronDown, type LucideIcon } from 'lucide-react'
import { Card } from '@/components/ui-shared/Card'
import { cn } from '@/lib/utils'

interface CollapsibleCardProps {
  title: string
  icon?: LucideIcon
  subtitle?: string
  right?: ReactNode
  badge?: string
  defaultOpen?: boolean
  children: ReactNode
  className?: string
}

export function CollapsibleCard({ title, icon: Icon, subtitle, right, badge, defaultOpen = true, children, className }: CollapsibleCardProps) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <Card className={cn('p-0', className)}>
      <div className="flex items-center gap-3 px-4 py-3">
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
          {Icon && <Icon className="size-4 shrink-0 text-brand" aria-hidden />}
          <span className="text-sm font-semibold">{title}</span>
          {badge && <span className="rounded bg-ink/10 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-muted uppercase">{badge}</span>}
          {subtitle && <span className="truncate text-[11px] text-muted">{subtitle}</span>}
          <ChevronDown className={cn('ml-auto size-4 text-muted transition-transform', !open && '-rotate-90')} aria-hidden />
        </button>
        {right}
      </div>
      {open && <div className="border-t border-line px-4 py-3">{children}</div>}
    </Card>
  )
}

export const linkBtn = 'text-xs text-brand hover:underline focus-visible:outline-1 focus-visible:outline-brand'
