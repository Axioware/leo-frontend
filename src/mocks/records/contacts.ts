import { DEMO_NOW } from '@/mocks/now'
import type { ExtraContact, SavedContactFilter } from '@/types/records'

const D = 86_400_000
const now = DEMO_NOW.getTime()
const FIRST = ['Ari', 'Bay', 'Cory', 'Dell', 'Eden', 'Flynn', 'Gale', 'Hollis', 'Idris', 'Joss', 'Kit', 'Lark', 'Milo', 'Nova', 'Onyx']
const LAST = ['Sterling', 'Marsh', 'Bellamy', 'Crane', 'Dorsey']

export const seedExtraContacts = (): ExtraContact[] => FIRST.map((f, i) => ({
  id: `xc_${i + 1}`, name: `${f} ${LAST[i % LAST.length]}`, phone: `(555) 010-${String(6000 + i * 11).slice(-4)}`, email: `${f.toLowerCase()}@example.invalid`, address: '', city: '', state: '', zip: '',
  source: ['Web form', 'Call', 'Text', 'Manual'][i % 4], tags: i % 3 === 0 ? ['Follow up'] : [], notes: '', createdAt: now - (i + 1) * 2 * D, archived: i === 14,
}))

export const seedContactFilters: SavedContactFilter[] = [
  { id: 'cf1', name: 'Buyer Under Contract', shared: false, criteria: { status: 'Under Contract' } },
  { id: 'cf2', name: 'Shared with the team', shared: true, criteria: { tag: 'Follow up' } },
]
