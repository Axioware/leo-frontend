import { format } from 'date-fns'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { formatMoney } from '@/lib/format'

export function NovationHistoryPopover({ history }: { history: { value: number; at: number }[] }) {
  if (!history.length) return null
  return (
    <Popover>
      <PopoverTrigger className="text-[10px] text-brand hover:underline">show the changes</PopoverTrigger>
      <PopoverContent align="end" className="w-56 gap-1 border border-line bg-surface p-3">
        <p className="text-eyebrow">Novation MAO changes</p>
        {[...history].reverse().map((h) => <p key={h.at} className="flex justify-between text-xs"><span className="text-muted">{format(h.at, 'MMM d, yyyy')}</span><span className="tabular-nums">{formatMoney(h.value)}</span></p>)}
      </PopoverContent>
    </Popover>
  )
}
