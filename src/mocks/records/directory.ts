import { mulberry32 } from '@/mocks/management/generator'
import { seedBuyerList } from '@/mocks/comms/buyers'
import type { DirectoryCategory, DirectoryContact } from '@/types/records'

export const categoryLabels: Record<DirectoryCategory, string> = {
  buyers: 'Buyers', title: 'Title Cos', attorneys: 'Attorneys', realtors: 'Realtors', photographers: 'Photographers', repairs: 'Repairs', jv: 'JV', other: 'Other', spam: 'Spam', unknown: 'Unknown',
}
export const categoryOrder = Object.keys(categoryLabels) as DirectoryCategory[]

const FIRST = ['Mara', 'Nolan', 'Orla', 'Piers', 'Quinn', 'Rowan', 'Sloane', 'Tate', 'Uma', 'Vince', 'Willa', 'Xander']
const LAST = ['Quillon', 'Teague', 'Fenwick', 'Aldridge', 'Marlowe', 'Ashby', 'Pruitt', 'Winslow', 'Hartwell', 'Okoye']
const CITIES: [string, string, string][] = [['Springfield', 'Example County', 'TX'], ['Fairview', 'Sample County', 'OH'], ['Riverton', 'Demo County', 'GA'], ['Lakeside', 'Example County', 'FL']]
const COMPANY: Record<string, string[]> = {
  title: ['Harbor Title Co.', 'Keystone Title', 'Beacon Escrow'], attorneys: ['Ashby Legal', 'Pruitt & Winslow', 'Hartwell Law'], realtors: ['Maple Street Realty', 'Beacon Brokers', 'Keystone Realty'],
  photographers: ['Clear Frame Photo', 'Sunrise Studio'], repairs: ['Redline Roofing', 'Bright Paint Co.', 'Solid Foundation Repair'], jv: ['Northgate Partners'], other: ['Example Supply'], spam: ['Totally Real Leads'], unknown: [''],
}
const COUNTS: [DirectoryCategory, number][] = [['title', 6], ['attorneys', 5], ['realtors', 8], ['photographers', 4], ['repairs', 5], ['jv', 3], ['other', 2], ['spam', 2], ['unknown', 2]]

export function seedDirectory(): DirectoryContact[] {
  const rng = mulberry32(9090)
  const out: DirectoryContact[] = seedBuyerList().map((b, i): DirectoryContact => {
    const [first, ...rest] = b.name.split(' ')
    return {
      id: b.id, category: 'buyers', firstName: first, lastName: rest.join(' '), company: b.company, phone: b.phone, phoneType: (['Mobile', 'Landline', 'VoIP'] as const)[i % 3], email: b.email, website: i % 3 === 0 ? 'example.invalid' : '',
      address: b.street, city: b.city, county: b.county, state: b.state, tags: b.tags, notes: i % 4 === 0 ? 'Buys cash, closes in 10 days.' : '', favorite: i % 7 === 0, rank: 1 + (i % 5), deals: 2 + (i % 9), closed: i % 5,
      buyBox: { markets: b.markets, minPrice: b.minPrice, maxPrice: b.maxPrice, types: [b.type], optedIn: b.optedIn },
    }
  })
  let n = 0
  for (const [category, count] of COUNTS) {
    for (let i = 0; i < count; i++) {
      n++
      const [city, county, state] = CITIES[n % CITIES.length]
      const names = COMPANY[category]
      const unknown = category === 'unknown'
      out.push({
        id: `dc_${n}`, category, firstName: unknown ? '' : FIRST[n % FIRST.length], lastName: unknown ? '' : LAST[n % LAST.length], company: names[i % names.length], phone: `(555) 010-${String(4000 + n * 17).slice(-4)}`,
        phoneType: unknown ? 'Unknown' : (['Mobile', 'Landline', 'VoIP'] as const)[n % 3], email: unknown ? '' : `contact${n}@example.invalid`, website: i % 2 ? 'example.invalid' : '', address: unknown ? '' : `${100 + n} Example Street`, city: unknown ? '' : city,
        county: unknown ? '' : county, state: unknown ? '' : state, tags: unknown ? [] : [category === 'repairs' ? 'roofing' : 'preferred'], notes: '', favorite: rng() < 0.1, rank: unknown ? 2 : 1 + Math.floor(rng() * 5), deals: Math.floor(rng() * 6), closed: Math.floor(rng() * 3),
        buyBox: { markets: [], minPrice: 0, maxPrice: 0, types: [], optedIn: true },
      })
    }
  }
  return out
}
