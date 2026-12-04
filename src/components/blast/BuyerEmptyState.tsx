import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

interface Props { icon: LucideIcon; title: string; description: string; action?: { label: string; to?: string; onClick?: () => void } }

/** Dashed empty-state card shared by every Buyer Blast tab. */
export function BuyerEmptyState({ icon: Icon, title, description, action }: Props) {
  const cls = 'inline-flex h-9 items-center rounded-lg bg-brand-strong px-4 text-xs font-medium text-white'
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-line p-10 text-center">
      <Icon className="size-8 text-muted-2" aria-hidden />
      <p className="text-sm font-semibold">{title}</p><p className="max-w-sm text-xs text-muted">{description}</p>
      {action && (action.to ? <Link to={action.to} className={`${cls} mt-2`}>{action.label}</Link> : <button type="button" onClick={action.onClick} className={`${cls} mt-2`}>{action.label}</button>)}
    </div>
  )
}
