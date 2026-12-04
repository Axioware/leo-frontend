import { DEMO_NOW } from '@/mocks/now'
import type { BlastDeal } from '@/types/comms'

const now = DEMO_NOW.getTime()
const D = 86_400_000

export const seedDeals: BlastDeal[] = [
  { id: 'dl1', address: '318 Test Lane', city: 'Fairview', state: 'ST', zip: '00000', arv: 285000, rehab: 38000, price: 172000, type: 'Wholesale', beds: 3, baths: 2, sqft: 1480, lot: '0.18 ac', offersDue: now + 4 * D, link: 'https://example.invalid/deals/318-test-lane', page: 'https://example.invalid/d/318', custom: { roof: 'Replaced 2019' } },
  { id: 'dl2', address: '601 Maple Court', city: 'Lakeside', state: 'ST', zip: '00000', arv: 340000, rehab: 52000, price: 205000, type: 'Cash MLS', beds: 4, baths: 2, sqft: 1920, lot: '0.25 ac', offersDue: now + 6 * D, link: 'https://example.invalid/deals/601-maple', page: 'https://example.invalid/d/601', custom: { roof: 'Needs work' } },
  { id: 'dl3', address: '92 Orchard Drive', city: 'Springfield', state: 'ST', zip: '00000', arv: 225000, rehab: 24000, price: 128000, type: 'Wholesale', beds: 2, baths: 1, sqft: 1050, lot: '0.12 ac', offersDue: now + 3 * D, link: 'https://example.invalid/deals/92-orchard', page: 'https://example.invalid/d/92', custom: {} },
  { id: 'dl4', address: '14 Riverside Place', city: 'Riverton', state: 'ST', zip: '00000', arv: 410000, rehab: 61000, price: 248000, type: 'Novation', beds: 4, baths: 3, sqft: 2240, lot: '0.31 ac', offersDue: now + 8 * D, link: 'https://example.invalid/deals/14-riverside', page: 'https://example.invalid/d/14', custom: { occupancy: 'Vacant' } },
  { id: 'dl5', address: '205 Cedar Avenue', city: 'Hillcrest', state: 'ST', zip: '00000', arv: 198000, rehab: 19000, price: 112000, type: 'Wholesale', beds: 3, baths: 1, sqft: 1190, lot: '0.15 ac', offersDue: now + 5 * D, link: 'https://example.invalid/deals/205-cedar', page: 'https://example.invalid/d/205', custom: {} },
]
