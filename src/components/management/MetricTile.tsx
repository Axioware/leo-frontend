import { InfoPopover } from '@/components/management/InfoPopover'
import { cn } from '@/lib/utils'

interface MetricTileProps {
  label: string
  value: string
  footnote?: string
  info?: string
  tone?: 'default' | 'success' | 'danger'
  className?: string
}

export function MetricTile({ label, value, footnote, info, tone = 'default', className }: MetricTileProps) {
  return (
    <div className={cn('rounded-xl border border-line bg-paper/40 p-4', className)}>
      <div className="flex items-center gap-1.5">
        <span className="text-eyebrow">{label}</span>
        {info && <InfoPopover text={info} label={`About ${label}`} />}
      </div>
      <div className={cn('mt-2 font-numerals !text-[34px]', tone === 'success' && 'text-success', tone === 'danger' && 'text-danger')}>{value}</div>
      {footnote && <p className="mt-1 text-[11px] text-muted">{footnote}</p>}
    </div>
  )
}
