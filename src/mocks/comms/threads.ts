import { DEMO_NOW } from '@/mocks/now'
import { buildEvents } from '@/mocks/comms/messages'
import type { SavedThreadFilter, Thread, TimelineEvent } from '@/types/comms'

const now = DEMO_NOW.getTime()
const H = 3_600_000

type Seed = Omit<Thread, 'lastEventAt' | 'starred' | 'archived' | 'blocked' | 'propertyIdx'> & { events: number; seed: number; unsavedScript?: boolean; rep: string }

const seeds: Seed[] = [
  { id: 'th1', leadId: 'ld_0008', contactName: 'Amy Carino', phone: '(555) 010-0111', email: 'amy.carino@example.invalid', isSaved: true, assigneeId: 'blake', lineId: 'line-blake', pipeline: 'Active Leads', stage: 'Discovery', leadAgeDays: 14, temperature: 'hot', side: 'acquisitions', unread: 2, addresses: ['100 Example Lane, Springfield, ST 00000', '22 Sample Court, Springfield, ST 00000'], events: 12, seed: 3, rep: 'Blake' },
  { id: 'th2', leadId: 'ld_0009', contactName: 'Rose Almodovar', phone: '(555) 010-0112', email: 'rose.a@example.invalid', isSaved: true, assigneeId: 'hunter', lineId: 'line-bot', pipeline: 'Active Leads', stage: 'Contact Made', leadAgeDays: 9, temperature: 'hot', side: 'acquisitions', unread: 1, addresses: ['48 Demo Street, Fairview, ST 00000'], events: 9, seed: 4, rep: 'Hunter' },
  { id: 'th3', leadId: 'ld_0010', contactName: 'Norbert Pickett', phone: '(555) 010-0113', isSaved: true, assigneeId: 'blake', lineId: 'line-blake', pipeline: 'Active Leads', stage: 'New Leads', leadAgeDays: 3, temperature: 'normal', side: 'acquisitions', unread: 0, addresses: ['7 Placeholder Way, Riverton, ST 00000'], events: 6, seed: 5, rep: 'Blake' },
  { id: 'th4', leadId: 'ld_0011', contactName: 'Braham Singh', phone: '(555) 010-0114', email: 'braham@example.invalid', isSaved: true, assigneeId: 'hunter', lineId: 'line-leads', pipeline: 'Active Leads', stage: 'Offers Made', leadAgeDays: 21, temperature: 'normal', side: 'acquisitions', unread: 0, addresses: ['310 Orchard Drive, Lakeside, ST 00000'], events: 14, seed: 6, rep: 'Hunter' },
  { id: 'th5', leadId: 'ld_0012', contactName: 'Brandon Hughes', phone: '(555) 010-0115', isSaved: true, assigneeId: 'dana', lineId: 'line-bot', pipeline: 'Cold Leads', stage: 'Nurture', leadAgeDays: 40, temperature: 'normal', side: 'acquisitions', unread: 0, addresses: ['55 Cedar Avenue, Hillcrest, ST 00000'], events: 7, seed: 8, rep: 'Dana' },
  { id: 'th6', leadId: 'ld_0013', contactName: 'April Horman', phone: '(555) 010-0117', email: 'april.h@example.invalid', isSaved: true, assigneeId: 'blake', lineId: 'line-blake', pipeline: 'Dead Leads', stage: 'Not Selling', leadAgeDays: 60, temperature: 'dead', side: 'acquisitions', unread: 0, addresses: ['9 Willow Road, Brookdale, ST 00000'], events: 5, seed: 9, rep: 'Blake' },
  { id: 'th7', leadId: 'ld_0014', contactName: 'Casey Whitlock', phone: '(555) 010-0118', isSaved: true, assigneeId: null, lineId: 'line-rei', pipeline: 'Active Leads', stage: 'Due Diligence', leadAgeDays: 6, temperature: 'normal', side: 'acquisitions', unread: 3, addresses: ['81 Riverside Place, Westport, ST 00000'], events: 8, seed: 10, rep: 'Hunter' },
  { id: 'th8', leadId: null, contactName: '(414) 555-0116', phone: '(414) 555-0116', isSaved: false, assigneeId: 'blake', lineId: 'line-leads', pipeline: '—', stage: '—', leadAgeDays: 0, temperature: 'normal', side: 'acquisitions', unread: 1, addresses: [], events: 3, seed: 11, unsavedScript: true, rep: 'Blake' },
  { id: 'th9', leadId: null, contactName: '(949) 555-0150', phone: '(949) 555-0150', isSaved: false, assigneeId: null, lineId: 'line-leads', pipeline: '—', stage: '—', leadAgeDays: 0, temperature: 'normal', side: 'acquisitions', unread: 1, addresses: [], events: 3, seed: 12, unsavedScript: true, rep: 'Hunter' },
  { id: 'th10', leadId: 'ld_0127', contactName: 'Jamie Rivera', phone: '(555) 010-0121', isSaved: true, assigneeId: 'dana', lineId: 'line-blake', pipeline: 'Deals', stage: 'In Escrow', leadAgeDays: 30, temperature: 'hot', side: 'dispositions', unread: 0, addresses: ['318 Test Lane, Fairview, ST 00000'], events: 6, seed: 14, rep: 'Dana' },
  { id: 'th11', leadId: 'ld_0128', contactName: 'Sky Navarro', phone: '(555) 010-0122', isSaved: true, assigneeId: 'blake', lineId: 'line-bot', pipeline: 'Deals', stage: 'Marketing / On Market', leadAgeDays: 25, temperature: 'normal', side: 'dispositions', unread: 0, addresses: ['601 Maple Court, Lakeside, ST 00000'], events: 5, seed: 15, rep: 'Blake' },
  { id: 'th12', leadId: null, contactName: 'Avery Stone', phone: '(555) 010-0131', isSaved: true, assigneeId: 'dana', lineId: 'line-bot', pipeline: 'Buyer list', stage: 'Opted in', leadAgeDays: 90, temperature: 'normal', side: 'blast', unread: 0, addresses: [], events: 4, seed: 16, rep: 'Dana' },
  { id: 'th13', leadId: null, contactName: 'Blake Hartley', phone: '(555) 010-0132', isSaved: true, assigneeId: 'hunter', lineId: 'line-bot', pipeline: 'Buyer list', stage: 'Opted in', leadAgeDays: 70, temperature: 'normal', side: 'blast', unread: 0, addresses: [], events: 4, seed: 17, rep: 'Hunter' },
]

const repIds: Record<string, string> = { Blake: 'blake', Hunter: 'hunter', Dana: 'dana' }

export function seedThreads(): { threads: Thread[]; events: Record<string, TimelineEvent[]> } {
  const events: Record<string, TimelineEvent[]> = {}
  const threads = seeds.map((s): Thread => {
    const evs = buildEvents({ threadId: s.id, first: s.contactName.split(' ')[0], address: (s.addresses[0] ?? 'your property').split(',')[0], rep: s.rep, repId: repIds[s.rep], seed: s.seed, count: s.events, unsaved: s.unsavedScript })
    if (s.id === 'th1' || s.id === 'th4') evs.push({ id: `${s.id}_note`, threadId: s.id, kind: 'note', at: now - 6 * H, byId: 'hunter', body: 'Seller prefers texts after 5 PM. Roof is the main concern.' })
    events[s.id] = evs
    const { events: _e, seed: _s, unsavedScript: _u, rep: _r, ...t } = s
    void _e; void _s; void _u; void _r
    return { ...t, starred: s.id === 'th2', archived: false, blocked: false, propertyIdx: 0, lastEventAt: evs.at(-1)?.at ?? now - H }
  })
  return { threads, events }
}

export const defaultSavedFilters: SavedThreadFilter[] = [
  { id: 'sf-hot', name: 'Buyer Under Contract', shared: true, criteria: { role: 'dispositions' } },
  { id: 'sf-mine-hot', name: 'My hot leads', shared: false, criteria: { rep: 'blake', temperature: 'hot' } },
]
