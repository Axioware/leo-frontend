import type { RecipientStatus } from '@/types/comms'

export const statusLabel: Record<RecipientStatus, string> = { delivered: 'Delivered', replied: 'Replied', interested: 'Interested', offer: 'Offer', not_interested: 'Not interested', opted_out: 'Opted out', no_reply: 'No reply' }
export const statusStyle: Record<RecipientStatus, string> = {
  delivered: 'bg-ink/10 text-muted', replied: 'bg-brand/15 text-brand', interested: 'bg-success/15 text-success', offer: 'bg-gold/20 text-amber-300',
  not_interested: 'bg-danger/15 text-danger', opted_out: 'bg-danger/25 text-danger', no_reply: 'bg-ink/5 text-muted-2',
}
