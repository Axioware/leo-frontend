import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { CurrencyInput } from '@/components/crm/CurrencyInput'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { formatMoney } from '@/lib/format'
import { format } from 'date-fns'

interface Item { id: string; label: string; amount: number; date: number }

function ListBlock({ title, items, onAdd, onRemove, hint }: { title: string; items: Item[]; onAdd: (label: string, amount: number) => void; onRemove: (id: string) => void; hint?: string }) {
  const [open, setOpen] = useState(false)
  const [label, setLabel] = useState('')
  const [amount, setAmount] = useState<number | null>(null)
  return (
    <div className="border-b border-line py-2 text-xs">
      <div className="flex items-center justify-between">
        <span className="text-muted">{title}{items.length === 0 && <span className="ml-3 text-muted-2">None yet</span>}</span>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger className="text-brand hover:underline" aria-label={`Add ${title.toLowerCase()}`}>+ Add</PopoverTrigger>
          <PopoverContent align="end" className="w-60 border border-line bg-surface p-3">
            <input aria-label="Label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label" className="h-8 rounded-md border border-line bg-paper px-2 text-xs" />
            <CurrencyInput label="Amount" value={amount} onChange={setAmount} />
            <button type="button" disabled={!label.trim() || !amount} onClick={() => { onAdd(label.trim(), amount!); setLabel(''); setAmount(null); setOpen(false) }} className="h-8 rounded-lg bg-brand-strong text-xs font-medium text-white disabled:opacity-50">Add</button>
          </PopoverContent>
        </Popover>
      </div>
      {hint && items.length > 0 && <p className="mt-1 text-[10px] text-muted-2">{hint}</p>}
      {items.length > 0 && (
        <ul className="mt-1.5 space-y-1">
          {items.map((i) => (
            <li key={i.id} className="flex items-center justify-between rounded-md bg-ink/5 px-2 py-1"><span>{i.label} <span className="text-muted-2">· {format(i.date, 'MMM d')}</span></span>
              <span className="flex items-center gap-2 tabular-nums">{formatMoney(i.amount)}<button type="button" aria-label={`Remove ${i.label}`} onClick={() => onRemove(i.id)} className="text-muted-2 hover:text-danger"><Trash2 className="size-3.5" /></button></span></li>
          ))}
          <li className="px-2 text-right text-[11px] text-muted">Total {formatMoney(items.reduce((s, i) => s + i.amount, 0))}</li>
        </ul>
      )}
    </div>
  )
}

export const ExpenseList = (p: Omit<Parameters<typeof ListBlock>[0], 'title'>) => <ListBlock title="Expenses" {...p} />
export const RetradeList = (p: Omit<Parameters<typeof ListBlock>[0], 'title'>) => <ListBlock title="Retrade" hint="Retrades are listed here but not subtracted from profit unless they change the price." {...p} />
