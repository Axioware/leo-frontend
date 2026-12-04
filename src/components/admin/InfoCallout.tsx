import { AlertTriangle, CheckCircle2, Info } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

const styles = { info: 'border-brand/40 bg-brand/10', warning: 'border-amber-500/40 bg-amber-500/10 text-amber-100', success: 'border-success/40 bg-success/10' }
const icons = { info: Info, warning: AlertTriangle, success: CheckCircle2 }

export function InfoCallout({ variant = 'info', children, className }: { variant?: keyof typeof styles; children: ReactNode; className?: string }) {
  const Icon = icons[variant]
  return <div role={variant === 'warning' ? 'alert' : 'note'} className={cn('flex gap-2.5 rounded-xl border px-3 py-2.5 text-xs leading-relaxed', styles[variant], className)}><Icon className="mt-0.5 size-4 shrink-0" aria-hidden /><div className="min-w-0 flex-1">{children}</div></div>
}
