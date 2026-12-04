import type { Buyer } from '@/types/crm'

const buyerNames = ['Avery Stone', 'Blake Hartley', 'Corin Vale', 'Dana Whitlock', 'Emery Finch', 'Frankie Dunn', 'Gray Holloway', 'Harlow Pike', 'Indigo Marsh', 'Jules Everett', 'Kendall Rook', 'Lennox Shaw']
const companies = ['Oakline Holdings', 'Brightpath Homes', 'Cedar & Pine Capital', 'Northgate Investments', 'Willow Row LLC', 'Harbor Light Properties']
const agentNames = ['Mara Quillon', 'Nolan Teague', 'Orla Fenwick', 'Piers Aldridge', 'Quinn Marlowe', 'Rowan Ashby', 'Sloane Pruitt', 'Tate Winslow']

export const buyers: Buyer[] = [
  ...buyerNames.map((name, i): Buyer => ({
    id: `by_${i + 1}`, name, company: companies[i % companies.length], phone: `(555) 010-${String(2000 + i * 37).slice(-4)}`,
    buyBox: ['SFR, 3+ bed', 'Flips under $300k', 'Rentals, any condition', 'Cash only, quick close'][i % 4], maxPrice: 150000 + (i % 6) * 50000, kind: 'buyer',
  })),
  ...agentNames.map((name, i): Buyer => ({
    id: `ag_${i + 1}`, name, company: ['Keystone Realty', 'Maple Street Realty', 'Beacon Brokers'][i % 3], phone: `(555) 010-${String(3000 + i * 41).slice(-4)}`,
    buyBox: 'Listing agent', maxPrice: 0, kind: 'agent',
  })),
]
export const buyerById = (id: string) => buyers.find((b) => b.id === id)
