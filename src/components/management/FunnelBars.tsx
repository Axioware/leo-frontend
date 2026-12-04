import { InfoPopover } from '@/components/management/InfoPopover'
import { cn } from '@/lib/utils'

export interface FunnelRow {
  label: string
  value: number
  info?: string
  caption?: string
}

export function FunnelBars({ rows, formatValue = (n: number) => n.toLocaleString('en-US') }: { rows: FunnelRow[]; formatValue?: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => {
        const last = i === rows.length - 1 && r.label.toLowerCase().startsWith('contracts')
        return (
          <li key={r.label}>
            <div className="mb-1 flex items-center gap-1.5 text-[11px] text-muted">
              <span className="font-medium text-ink">{r.label}</span>
              {r.info && <InfoPopover text={r.info} label={`About ${r.label}`} />}
              {r.caption && <span className="ml-1 text-[10px] text-muted-2">{r.caption}</span>}
              <span className="ml-auto font-numerals !text-[18px] text-ink">{formatValue(r.value)}</span>
            </div>
            <div className="h-2 rounded-full bg-ink/5">
              <div className={cn('h-full rounded-full', last ? 'bg-success' : 'bg-brand-strong')} style={{ width: `${(r.value / max) * 100}%`, minWidth: r.value > 0 ? 6 : 0 }} />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
