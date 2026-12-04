export type Channel = 'text' | 'email' | 'call' | 'voicemail'
export type Direction = 'in' | 'out'
export type DeliveryStatus = 'sending' | 'delivered' | 'failed'
export type CallOutcome = 'answered' | 'no_answer' | 'voicemail_left' | 'busy' | 'missed'

export interface Line { id: string; label: string; number: string; kind: 'vendor' | 'bot' | 'personal' }
export interface CommsUser { id: string; name: string; role: 'acquisitions' | 'dispositions' | 'underwriter' | 'tc' | 'manager'; team: string }

export type ThreadSide = 'acquisitions' | 'dispositions' | 'blast'
export type ThreadTemperature = 'hot' | 'normal' | 'dead'

export interface Thread {
  id: string
  leadId: string | null
  contactName: string
  phone: string
  email?: string
  isSaved: boolean
  assigneeId: string | null
  lineId: string
  pipeline: string
  stage: string
  leadAgeDays: number
  temperature: ThreadTemperature
  side: ThreadSide
  starred: boolean
  archived: boolean
  blocked: boolean
  unread: number
  lastEventAt: number
  addresses: string[]
  propertyIdx: number
}

interface EventBase { id: string; threadId: string; at: number; byId: string | null }
export type TimelineEvent =
  | (EventBase & { kind: 'text'; direction: Direction; body: string; status: DeliveryStatus; auto: boolean; scheduled?: boolean })
  | (EventBase & { kind: 'call'; direction: Direction; durationSec: number; outcome: CallOutcome; hasRecording: boolean })
  | (EventBase & { kind: 'voicemail'; durationSec: number; transcript: string })
  | (EventBase & { kind: 'email'; direction: Direction; subject: string; body: string; from: string; to: string })
  | (EventBase & { kind: 'appointment'; when: number })
  | (EventBase & { kind: 'note'; body: string })

export type InboxScope = 'mine' | 'team'
export type InboxTab = 'inbox' | 'unsaved' | 'calls' | 'mail'
export type InboxSort = 'newest' | 'oldest' | 'unread'

export interface ThreadFilterState { side: ThreadSide; rep: string | null; team: string | null; role: string | null; created: 'any' | 'today' | '7d' | '30d'; savedId: string | null }
export interface SavedThreadFilter { id: string; name: string; shared: boolean; criteria: Partial<Omit<ThreadFilterState, 'savedId'>> & { temperature?: ThreadTemperature } }

export interface CallRecord { id: string; name: string | null; phone: string; direction: Direction; outcome: CallOutcome; durationSec: number; at: number; byId: string | null; leadId: string | null; threadId: string | null; note: string }
export interface VoicemailRecord { id: string; name: string | null; phone: string; durationSec: number; at: number; transcript: string; unread: boolean; leadId: string | null }
export interface EmailThread { id: string; subject: string; from: string; fromEmail: string; snippet: string; at: number; count: number; unread: boolean; messages: { id: string; from: string; at: number; body: string }[] }

export interface ActiveCall { id: string; name: string | null; phone: string; lineId: string; threadId: string | null; leadId: string | null; byDialer: boolean }

/* ------------------------------ Dialer ------------------------------ */
export type DialOrder = 'board' | 'newest' | 'oldest' | 'random'
export interface DialerConfig {
  listId: string | null
  board: string | null
  stages: string[]
  tags: string[]
  sources: string[]
  reps: string[]
  lastContact: 'any' | '7d' | '30d' | 'never'
  order: DialOrder
  script: string
  linesAtOnce: 1 | 2 | 3
  lines: string[]
  triesPerDay: number
  waitHours: number
  numbers: 'all' | 'primary'
  restDays: number
  stopAfter: number
  voicemail: 'hangup' | 'recorded'
  secondPerson: 'hangup' | 'message'
  missText: 'none' | 'template'
  templateId: string | null
  afterCall: 'wait' | 'auto10'
  ignoreVendorWarning: boolean
}
export interface DialerList { id: string; name: string; board: string; stages: string[]; tags: string[]; order: DialOrder; lastUsed: number | null; summary: string }
export type DialOutcome = 'interested' | 'not_interested' | 'call_back' | 'wrong_number' | 'dnc' | 'voicemail' | 'no_answer' | 'skipped'
export interface DialerSession {
  id: string; at: number; repId: string; list: string; lines: number; dials: number; conversations: number; voicemails: number; talkSec: number
  outcomes: Partial<Record<DialOutcome, number>>
}
export type LiveLineState = 'idle' | 'ringing' | 'answered' | 'voicemail' | 'no_answer' | 'dropped'
export interface LiveLine { slot: number; leadId: string | null; name: string; phone: string; fromLine: string; state: LiveLineState; ringLeft: number }
export interface LiveSession {
  id: string; startedAt: number; status: 'running' | 'paused'; phase: 'dialing' | 'talking' | 'between'; queue: string[]; cursor: number
  lines: LiveLine[]; currentSlot: number | null; talkSec: number; callSec: number; dials: number; conversations: number; voicemails: number
  outcomes: Partial<Record<DialOutcome, number>>; countdown: number | null; notes: string; seed: number; linesAtOnce: number; listName: string; afterCall: 'wait' | 'auto10'
}

/* ------------------------------ Buyer blast ------------------------------ */
export interface Buyer {
  id: string; name: string; company: string; phone: string; email: string; type: 'flipper' | 'landlord' | 'builder'
  markets: string[]; counties: string[]; minPrice: number; maxPrice: number; tags: string[]; optedIn: boolean
  lastBlastedAt: number | null; lastResponse: string | null; street: string; city: string; county: string; state: string
}
export interface BlastDeal {
  id: string; address: string; city: string; state: string; zip: string; arv: number; rehab: number; price: number; type: string
  beds: number; baths: number; sqft: number; lot: string; offersDue: number; link: string; page: string; custom: Record<string, string>
}
export interface MessageTemplate { id: string; name: string; channel: 'text' | 'email'; subject?: string; body: string }
export interface FollowUpStep { id: string; delayMinutes: number; channel: 'text' | 'email'; subject?: string; body: string }
export interface FollowUp { id: string; name: string; stopOnReply: boolean; steps: FollowUpStep[] }
export type RecipientStatus = 'delivered' | 'replied' | 'interested' | 'offer' | 'not_interested' | 'opted_out' | 'no_reply'
export interface CampaignRecipient { buyerId: string; status: RecipientStatus; lastReply: string | null; repliedAt: number | null; followUp: string }
export interface Campaign {
  id: string; dealId: string; sentAt: number; channel: 'text' | 'email'; subject?: string; body: string; followUpId: string | null; recipients: CampaignRecipient[]
}
