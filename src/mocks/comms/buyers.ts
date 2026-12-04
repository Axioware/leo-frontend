import { DEMO_NOW } from '@/mocks/now'
import { mulberry32 } from '@/mocks/management/generator'
import type { Buyer } from '@/types/comms'

const NAMES = ['Avery Stone', 'Blake Hartley', 'Corin Vale', 'Dana Whitlock', 'Emery Finch', 'Frankie Dunn', 'Gray Holloway', 'Harlow Pike', 'Indigo Marsh', 'Jules Everett', 'Kendall Rook', 'Lennox Shaw', 'Marlow Quinn', 'Nico Albright', 'Oakley Brandt', 'Parker Lindsey', 'Quincy Moss', 'Reese Calloway', 'Sage Winters', 'Tatum Ridley', 'Unity Fenn', 'Vale Harmon', 'Wren Castillo', 'Zion Pryor']
const COMPANIES = ['Oakline Holdings', 'Brightpath Homes', 'Cedar & Pine Capital', 'Northgate Investments', 'Willow Row LLC', 'Harbor Light Properties']
const MARKETS = ['Springfield', 'Fairview', 'Riverton', 'Lakeside', 'Hillcrest', 'Brookdale']
const COUNTIES = ['Example County', 'Sample County', 'Demo County']
const TAGS = ['Cash', 'Fast close', 'Rehabber', 'Rental', 'New build', 'VIP']
const REPLIES = ['Send details', 'Interested, what is the price?', 'Not my area', 'Maybe next week']

export function seedBuyerList(): Buyer[] {
  const rng = mulberry32(7771)
  const now = DEMO_NOW.getTime()
  return NAMES.map((name, i): Buyer => {
    const min = 80000 + Math.floor(rng() * 4) * 20000
    return {
      id: `bu_${i + 1}`, name, company: COMPANIES[i % COMPANIES.length], phone: `(555) 010-${String(2000 + i * 13).slice(-4)}`, email: `${name.split(' ')[0].toLowerCase()}@example.invalid`,
      type: (['flipper', 'landlord', 'builder'] as const)[i % 3], markets: [MARKETS[i % 6], MARKETS[(i + 2) % 6]], counties: [COUNTIES[i % 3]], minPrice: min, maxPrice: min + 100000 + Math.floor(rng() * 4) * 50000,
      tags: [TAGS[i % 6], TAGS[(i + 3) % 6]], optedIn: i % 9 !== 8, lastBlastedAt: i % 4 === 0 ? null : now - (2 + Math.floor(rng() * 30)) * 86_400_000,
      lastResponse: i % 3 === 0 ? REPLIES[i % 4] : null, street: `${100 + i * 7} Example Avenue`, city: MARKETS[i % 6], county: COUNTIES[i % 3], state: 'ST',
    }
  })
}
