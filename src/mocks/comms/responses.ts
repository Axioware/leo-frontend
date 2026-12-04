import { DEMO_NOW } from '@/mocks/now'
import { mulberry32 } from '@/mocks/management/generator'
import type { CampaignRecipient, RecipientStatus, TimelineEvent } from '@/types/comms'

const now = DEMO_NOW.getTime()
const H = 3_600_000
const replies: Record<string, string[]> = {
  replied: ['Send me the details.', 'What is the address again?', 'Maybe, what is the closing timeline?'],
  interested: ['I am interested. Can I see it this week?', 'Yes, send the full package.'],
  offer: ['I can do $165,000 cash.', 'Offering $170k, close in 14 days.'],
  not_interested: ['Not a fit for me.', 'Outside my area, thanks.'],
  opted_out: ['STOP'],
}

export function buildRecipients(buyerIds: string[], seed: number, sentAt: number): CampaignRecipient[] {
  const rng = mulberry32(seed)
  const statuses: RecipientStatus[] = ['delivered', 'no_reply', 'no_reply', 'replied', 'interested', 'offer', 'not_interested', 'opted_out']
  return buyerIds.map((buyerId): CampaignRecipient => {
    const status = statuses[Math.floor(rng() * statuses.length)]
    const pool = replies[status]
    const replied = !!pool
    return { buyerId, status, lastReply: replied ? pool[Math.floor(rng() * pool.length)] : null, repliedAt: replied ? sentAt + Math.floor(rng() * 20 + 1) * H : null,
      followUp: replied ? 'Stopped: replied' : status === 'opted_out' ? 'Stopped: opted out' : `Step 1 due in ${1 + Math.floor(rng() * 20)}h` }
  })
}

export function recipientThread(campaignId: string, buyerId: string, body: string, sentAt: number, r: CampaignRecipient): TimelineEvent[] {
  const threadId = `${campaignId}:${buyerId}`
  const ev: TimelineEvent[] = [{ id: `${threadId}:out`, threadId, kind: 'text', at: sentAt, byId: 'dana', direction: 'out', body, status: 'delivered', auto: true }]
  if (r.lastReply && r.repliedAt) ev.push({ id: `${threadId}:in`, threadId, kind: 'text', at: r.repliedAt, byId: null, direction: 'in', body: r.lastReply, status: 'delivered', auto: false })
  void now
  return ev
}
