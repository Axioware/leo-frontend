import { DEMO_NOW } from '@/mocks/now'
import { buildRecipients } from '@/mocks/comms/responses'
import type { Campaign } from '@/types/comms'

const now = DEMO_NOW.getTime()
const D = 86_400_000
const ids = (n: number, off = 0) => Array.from({ length: n }, (_, i) => `bu_${((i + off) % 24) + 1}`)

export function seedCampaigns(): Campaign[] {
  const mk = (id: string, dealId: string, daysAgo: number, seed: number, off: number, body: string, followUpId: string | null): Campaign => {
    const sentAt = now - daysAgo * D
    return { id, dealId, sentAt, channel: 'text', body, followUpId, recipients: buildRecipients(ids(24, off), seed, sentAt) }
  }
  return [
    mk('cp1', 'dl1', 1, 101, 0, '{{deal_address}} - ARV {{deal_arv}}, rehab {{deal_rehab}}, asking {{deal_price}}. Want the details, {{buyer_first_name}}?', 'fu1'),
    mk('cp2', 'dl2', 4, 202, 3, 'Hi {{buyer_first_name}}, new {{deal_type}} deal in {{deal_city}}. Details: {{deal_page}}', 'fu1'),
    mk('cp3', 'dl3', 9, 303, 6, '{{deal_address}} - asking {{deal_price}}. Offers due {{deal_offers_due}}.', null),
  ]
}
