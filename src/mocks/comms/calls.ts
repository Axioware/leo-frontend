import { DEMO_NOW } from '@/mocks/now'
import type { CallRecord, VoicemailRecord } from '@/types/comms'

const now = DEMO_NOW.getTime()
const H = 3_600_000
const D = 24 * H

export const seedCalls: CallRecord[] = [
  { id: 'c1', name: 'Amy Carino', phone: '(555) 010-0111', direction: 'out', outcome: 'answered', durationSec: 134, at: now - 22 * H, byId: 'blake', leadId: 'ld_0008', threadId: 'th1', note: 'Blake Foster · Discovery call' },
  { id: 'c2', name: 'Pat Willow', phone: '(414) 555-0116', direction: 'in', outcome: 'missed', durationSec: 0, at: now - 2 * D, byId: null, leadId: null, threadId: 'th8', note: 'Unclaimed · missed' },
  { id: 'c3', name: 'Rose Almodovar', phone: '(555) 010-0112', direction: 'out', outcome: 'answered', durationSec: 15, at: now - 30 * H, byId: 'hunter', leadId: 'ld_0009', threadId: 'th2', note: 'Hunter Petersen · Pro…' },
  { id: 'c4', name: 'Norbert Pickett', phone: '(555) 010-0113', direction: 'out', outcome: 'voicemail_left', durationSec: 28, at: now - 3 * D, byId: 'blake', leadId: 'ld_0010', threadId: 'th3', note: 'Blake Foster · Voicemail' },
  { id: 'c5', name: 'Braham Singh', phone: '(555) 010-0114', direction: 'in', outcome: 'answered', durationSec: 312, at: now - 4 * D, byId: 'hunter', leadId: 'ld_0011', threadId: 'th4', note: 'Hunter Petersen · Offer talk' },
  { id: 'c6', name: 'Robin Hale', phone: '(949) 555-0150', direction: 'in', outcome: 'missed', durationSec: 0, at: now - 5 * D, byId: null, leadId: null, threadId: 'th9', note: 'Unclaimed · missed' },
  { id: 'c7', name: 'Brandon Hughes', phone: '(555) 010-0115', direction: 'out', outcome: 'no_answer', durationSec: 0, at: now - 6 * D, byId: 'dana', leadId: 'ld_0012', threadId: 'th5', note: 'Dana Ruiz · No answer' },
  { id: 'c8', name: 'April Horman', phone: '(555) 010-0117', direction: 'out', outcome: 'answered', durationSec: 62, at: now - 7 * D, byId: 'blake', leadId: 'ld_0013', threadId: 'th6', note: 'Blake Foster · Follow up' },
]

export const seedVoicemails: VoicemailRecord[] = [
  { id: 'vm1', name: 'Pat Willow', phone: '(414) 555-0116', durationSec: 41, at: now - 2 * D, transcript: 'Hi, I saw your sign about buying houses. Please call me back about my place.', unread: true, leadId: null },
  { id: 'vm2', name: 'Rose Almodovar', phone: '(555) 010-0112', durationSec: 22, at: now - 3 * D, transcript: 'Returning your call. I might be interested. Please try me again tomorrow.', unread: false, leadId: 'ld_0009' },
  { id: 'vm3', name: 'Robin Hale', phone: '(949) 555-0150', durationSec: 17, at: now - 5 * D, transcript: 'Hello, this is a message for the person who texted me about a house.', unread: true, leadId: null },
]
