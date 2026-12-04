import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card } from '@/components/ui-shared/Card'

interface Props { title: string; description?: string; icon?: LucideIcon; children: ReactNode; footer?: ReactNode; right?: ReactNode; className?: string }

export function SettingsCard({ title, description, icon: Icon, children, footer, right, className }: Props) {
  return (
    <Card className={`space-y-4 ${className ?? ''}`}>
      <div className="flex items-start gap-3">
        {Icon && <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand/15 text-brand"><Icon className="size-4" aria-hidden /></span>}
        <div className="min-w-0 flex-1"><h2 className="text-sm font-semibold">{title}</h2>{description && <p className="mt-0.5 text-xs text-muted">{description}</p>}</div>{right}
      </div>
      {children}
      {footer && <div className="border-t border-line pt-3">{footer}</div>}
    </Card>
  )
}
