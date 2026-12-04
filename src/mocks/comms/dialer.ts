import { DEMO_NOW } from '@/mocks/now'
import type { DialerConfig, DialerList, DialerSession } from '@/types/comms'

const now = DEMO_NOW.getTime()
const H = 3_600_000

export const defaultDialerConfig: DialerConfig = {
  listId: null, board: 'active', stages: [], tags: [], sources: [], reps: [], lastContact: 'any', order: 'board', script: '',
  linesAtOnce: 1, lines: ['line-bot'], triesPerDay: 2, waitHours: 4, numbers: 'all', restDays: 30, stopAfter: 10, voicemail: 'hangup', secondPerson: 'hangup',
  missText: 'none', templateId: null, afterCall: 'wait', ignoreVendorWarning: false,
}

export const seedLists: DialerList[] = []

export const seedSessions: DialerSession[] = [
  { id: 's1', at: now - 20 * H, repId: 'blake', list: 'Active Leads', lines: 2, dials: 64, conversations: 9, voicemails: 14, talkSec: 2280, outcomes: { interested: 3, not_interested: 4, call_back: 2, voicemail: 14, no_answer: 38 } },
  { id: 's2', at: now - 44 * H, repId: 'blake', list: 'Active Leads', lines: 1, dials: 41, conversations: 6, voicemails: 9, talkSec: 1500, outcomes: { interested: 2, not_interested: 3, call_back: 1, voicemail: 9, no_answer: 24 } },
  { id: 's3', at: now - 5 * 24 * H, repId: 'blake', list: 'Cold Leads', lines: 3, dials: 88, conversations: 7, voicemails: 20, talkSec: 1900, outcomes: { interested: 1, not_interested: 5, wrong_number: 1, voicemail: 20, no_answer: 61 } },
  { id: 's4', at: now - 8 * 24 * H, repId: 'blake', list: 'Active Leads', lines: 2, dials: 52, conversations: 8, voicemails: 11, talkSec: 2100, outcomes: { interested: 2, not_interested: 4, call_back: 2, voicemail: 11, no_answer: 33 } },
  { id: 's5', at: now - 12 * 24 * H, repId: 'hunter', list: 'On Market', lines: 1, dials: 30, conversations: 4, voicemails: 6, talkSec: 980, outcomes: { not_interested: 3, interested: 1, voicemail: 6, no_answer: 20 } },
  { id: 's6', at: now - 20 * 24 * H, repId: 'hunter', list: 'Active Leads', lines: 2, dials: 47, conversations: 5, voicemails: 10, talkSec: 1300, outcomes: { not_interested: 3, call_back: 2, voicemail: 10, no_answer: 32 } },
]
