import type { FollowUp } from '@/types/comms'

export const seedFollowUps: FollowUp[] = [
  { id: 'fu1', name: 'Two-touch buyer chase', stopOnReply: true, steps: [
    { id: 'fu1a', delayMinutes: 1440, channel: 'text', body: 'Still available, {{deal_address}}. Want the numbers?' },
    { id: 'fu1b', delayMinutes: 4320, channel: 'text', body: 'Last call on {{deal_address}}, {{buyer_first_name}}. Offers due {{deal_offers_due}}.' },
  ] },
  { id: 'fu2', name: 'Email nudge', stopOnReply: true, steps: [{ id: 'fu2a', delayMinutes: 2880, channel: 'email', subject: 'Still interested in {{deal_address}}?', body: 'Hi {{buyer_first_name}}, circling back on {{deal_address}}. Happy to send the full package.' }] },
]
