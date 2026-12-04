import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'

interface Props { open: boolean; onOpenChange: (o: boolean) => void; title: string; description: string; confirmLabel: string; onConfirm: () => void; danger?: boolean }

export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel, onConfirm, danger = true }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm"><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription>
        <div className="flex justify-end gap-2"><button type="button" onClick={() => onOpenChange(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button>
          <button type="button" onClick={() => { onConfirm(); onOpenChange(false) }} className={`h-9 rounded-lg px-4 text-xs font-medium text-white ${danger ? 'bg-danger' : 'bg-brand-strong'}`}>{confirmLabel}</button></div></DialogContent>
    </Dialog>
  )
}
