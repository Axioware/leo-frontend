import type { ReactNode } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  title: string
  description?: string
  submitLabel: string
  onSubmit: () => void
  disabled?: boolean
  headerRight?: ReactNode
  children: ReactNode
  wide?: boolean
}

export function RecordFormDialog({ open, onOpenChange, title, description, submitLabel, onSubmit, disabled, headerRight, children, wide }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`max-h-[90vh] overflow-y-auto ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}>
        <div className="flex items-center justify-between gap-2 pr-8"><DialogTitle>{title}</DialogTitle>{headerRight}</div>
        {description && <DialogDescription>{description}</DialogDescription>}
        <form onSubmit={(e) => { e.preventDefault(); onSubmit() }} className="space-y-3" noValidate>
          {children}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => onOpenChange(false)} className="h-9 rounded-lg border border-line px-4 text-xs hover:bg-ink/10">Cancel</button>
            <button type="submit" disabled={disabled} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">{submitLabel}</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
