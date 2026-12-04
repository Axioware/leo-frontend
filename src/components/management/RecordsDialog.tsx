import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import type { RecordsSpec } from '@/features/management/selectors/records'
import { cn } from '@/lib/utils'

interface InlineNumberLinkProps {
  value: number | string
  /** Lazily builds the records listing when the dialog opens. */
  records: () => RecordsSpec
  className?: string
}

/** A blue, dotted-underline number that opens a dialog listing the records behind it. */
export function InlineNumberLink({ value, records, className }: InlineNumberLinkProps) {
  const [open, setOpen] = useState(false)
  const spec = open ? records() : null
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn('text-brand underline decoration-dotted underline-offset-2 hover:text-brand-soft focus-visible:outline-1 focus-visible:outline-brand', className)}
      >
        {value}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogTitle>{spec?.title ?? 'Records'}</DialogTitle>
          <DialogDescription>{spec ? `${spec.rows.length} record${spec.rows.length === 1 ? '' : 's'}${spec.rows.length >= 200 ? ' (first 200 shown)' : ''}` : ''}</DialogDescription>
          <ul className="max-h-[360px] divide-y divide-line overflow-y-auto rounded-lg border border-line">
            {spec?.rows.length === 0 && <li className="p-4 text-center text-xs text-muted">No records.</li>}
            {spec?.rows.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium">{r.primary}</p>
                  {r.secondary && <p className="truncate text-[11px] text-muted">{r.secondary}</p>}
                </div>
                {r.value && <span className="shrink-0 text-xs text-muted">{r.value}</span>}
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  )
}
