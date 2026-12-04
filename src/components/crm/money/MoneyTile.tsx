import type { ReactNode } from 'react'
import { InfoPopover } from '@/components/management/InfoPopover'
import { formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'

interface MoneyTileProps {
  label: string
  value: number | null
  info?: string
  sub?: string
  variant?: 'neutral' | 'success' | 'danger'
  /** Replaces the value (e.g. an input while editing). */
  editor?: ReactNode
}

export function MoneyTile({ label, value, info, sub, variant = 'neutral', editor }: MoneyTileProps) {
  return (
    <div className={cn('rounded-xl border p-3', variant === 'success' ? 'border-success/40 bg-success/10' : variant === 'danger' ? 'border-danger/40 bg-danger/10' : 'border-line bg-paper/40')}>
      <p className="text-eyebrow flex items-center gap-1.5">{label}{info && <InfoPopover text={info} label={`About ${label}`} />}</p>
      <div className={cn('mt-1.5 text-xl font-semibold tabular-nums', value == null && 'text-muted-2', variant === 'success' && 'text-success', variant === 'danger' && 'text-danger')}>{editor ?? formatMoney(value)}</div>
      {sub && <p className="mt-0.5 text-[11px] text-muted">{sub}</p>}
    </div>
  )
}
