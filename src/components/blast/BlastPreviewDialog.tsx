import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { renderMergeFields } from '@/lib/merge-fields'
import type { BlastDeal, Buyer } from '@/types/comms'

interface Props { open: boolean; onOpenChange: (o: boolean) => void; deal: BlastDeal | null; buyer: Buyer | null; channel: 'text' | 'email'; subject: string; body: string }

export function BlastPreviewDialog({ open, onOpenChange, deal, buyer, channel, subject, body }: Props) {
  const ctx = { deal, buyer, repFirstName: 'Dana' }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogTitle>Preview</DialogTitle>
        <DialogDescription>Rendered for {buyer?.name ?? 'a sample buyer'}. Nothing is sent.</DialogDescription>
        {channel === 'email' && <p className="text-xs font-semibold">{renderMergeFields(subject, ctx) || '(no subject)'}</p>}
        <div className="rounded-2xl rounded-br-md bg-blue-600 p-3 text-xs text-white"><p className="whitespace-pre-wrap">{renderMergeFields(body, ctx) || 'Write a message to preview it.'}</p></div>
      </DialogContent>
    </Dialog>
  )
}
