import type { MessageTemplate } from '@/types/comms'

/** Saved message templates, used by the Inbox "/" picker, the Dialer "missed call" text and Buyer Blast. */
export const seedMessageTemplates: MessageTemplate[] = [
  { id: 'tpl1', name: 'Cash buyer, quick numbers', channel: 'text', body: '{{deal_address}} - ARV {{deal_arv}}, rehab {{deal_rehab}}, asking {{deal_price}}. Want the details, {{buyer_first_name}}?' },
  { id: 'tpl2', name: 'Fresh deal alert', channel: 'text', body: 'Hi {{buyer_first_name}}, new {{deal_type}} deal in {{deal_city}}: {{deal_beds}}bd/{{deal_baths}}ba, {{deal_sqft}} sqft. Offers due {{deal_offers_due}}. Details: {{deal_page}}' },
  { id: 'tpl3', name: 'Email pitch', channel: 'email', subject: 'New deal: {{deal_address}}', body: 'Hi {{buyer_first_name}},\n\nWe just locked up {{deal_address}}, {{deal_city}}. ARV {{deal_arv}}, rehab {{deal_rehab}}, price {{deal_price}}.\n\nSee photos and numbers: {{deal_page}}\n\n{{rep_first_name}}' },
]
export const inboxTemplates = [
  { id: 'it1', name: 'Check in', body: 'Hi {{buyer_first_name}}, this is {{rep_first_name}} with Atlas Homes. Just checking in. Is now a good time to talk?' },
  { id: 'it2', name: 'Offer ready', body: 'Hi {{buyer_first_name}}, I have a number ready for your property. When can we talk?' },
  { id: 'it3', name: 'Missed you', body: 'Sorry I missed you, {{buyer_first_name}}. I will try again tomorrow. Text me anytime.' },
]
