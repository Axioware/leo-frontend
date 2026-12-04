import type { ReactNode } from 'react'
import { InfoPopover } from '@/components/management/InfoPopover'
import { formatMoney } from '@/lib/format'

interface MoneyRowProps { label: string; value?: number | null; info?: string; sub?: string; editor?: ReactNode; display?: string; extra?: ReactNode }

export function MoneyRow({ label, value, info, sub, editor, display, extra }: MoneyRowProps) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line py-2 text-xs">
      <span className="flex items-center gap-1.5 text-muted">{label}{info && <InfoPopover text={info} label={`About ${label}`} />}</span>
      <span className="text-right">
        {editor ?? <span className={value == null && !display ? 'text-muted-2' : 'font-medium'}>{display ?? formatMoney(value ?? null)}</span>}
        {sub && <span className="block text-[10px] text-muted">{sub}</span>}
        {extra}
      </span>
    </div>
  )
}
