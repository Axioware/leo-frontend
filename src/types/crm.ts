export type Temperature = 'hot' | 'warm' | 'cold' | null
export type OwnerRole = 'acq' | 'dispo' | 'tc' | 'underwriter' | 'manager'
export type OwnerIds = Record<OwnerRole, string | null>

export interface Contact { id: string; name: string; phone: string; email: string; role: string; primary: boolean }

export interface Property {
  id: string
  address: string
  city: string
  state: string
  zip: string
  details: Record<string, string>
}

export interface Money {
  asking: number | null
  lastOffer: number | null
  arv: number | null
  cashMao: number | null
  rehab: number | null
  novationMao: number | null
  listPrice: number | null
  contractPrice: number | null
  projFee: number | null
  buyerPrice: number | null
  revenue: number | null
  targetFee: number | null
}

export interface Expense { id: string; label: string; amount: number; date: number }
export interface Retrade { id: string; label: string; amount: number; date: number }
export interface Comp { id: string; address: string; soldPrice: number; soldOn: number }
export interface Task {
  id: string; text: string; dueAt: number; reminder: string; assigneeId: string | null
  done: boolean; doneAt: number | null; sync: boolean; repeat: string | null
}
export interface Appointment { id: string; at: number; durationMin: number; location: string; notes: string; status: 'booked' | 'cancelled' }
export interface Note { id: string; text: string; authorId: string | null; at: number; pinned: boolean; audience: string; tag?: string; auto?: boolean }
export interface FileItem { id: string; name: string; size: number; at: number; kind: 'file' | 'link' }
export interface TcChecklistItem { id: string; label: string; dueAt: number; assigneeId: string | null; done: boolean }
export interface ContractDoc { id: string; name: string; kind: 'draft' | 'external'; at: number; amount?: number | null; fileName?: string }

export type EventCategory = 'stage' | 'role' | 'contract' | 'drip' | 'bot' | 'appointment' | 'other'
export type EventVariant = 'neutral' | 'stage' | 'person' | 'automation' | 'success' | 'contract'

export type TimelineItem =
  | { id: string; kind: 'system'; at: number; text: string; variant: EventVariant; category: EventCategory }
  | { id: string; kind: 'message'; at: number; channel: 'text' | 'email'; direction: 'in' | 'out'; text: string; subject?: string; contactId?: string; status?: string }
  | { id: string; kind: 'call'; at: number; direction: 'in' | 'out'; durationSec: number; repId: string | null; transcript?: string[]; recording?: string }
  | { id: string; kind: 'note'; at: number; text: string; authorId: string | null }

export interface TriageEntry { id: string; personId: string; amount?: number | null; date: number }
export interface Triage { buyers: TriageEntry[]; agents: TriageEntry[]; showings: TriageEntry[]; offers: TriageEntry[]; notInterested: TriageEntry[] }
export type TriageGroup = keyof Triage

export interface OwnerLookup {
  owner: string; mailing: string; loanBalance: number; equity: number; foreclosure: string
  liens: { type: string; amount: number }[]
}

export interface Lead {
  id: string
  createdAt: number
  name: string
  source: string
  vendor: string
  channel: string
  campaign: string
  tags: string[]
  listingTags: string[]
  temperature: Temperature
  stageId: string
  stageEnteredAt: number
  ownerIds: OwnerIds
  open: boolean
  afterHours: string | null
  botOn: boolean
  contacts: Contact[]
  properties: Property[]
  money: Money
  novationHistory: { value: number; at: number }[]
  dates: { closes: number | null; underContractOn: number | null; inspectionEnds: number | null; emdDue: number | null; wantsToSell: string | null }
  dealType: string | null
  buyerFunding: string | null
  buyerEmd: number | null
  lender: string | null
  emdHeldBy: string | null
  expenses: Expense[]
  retrades: Retrade[]
  comps: Comp[]
  payoff: number | null
  ownerLookup: OwnerLookup | null
  tcChecklist: TcChecklistItem[]
  customFields: Record<string, string | number | boolean | null>
  files: FileItem[]
  contractDocs: ContractDoc[]
  notes: Note[]
  tasks: Task[]
  appointments: Appointment[]
  timeline: TimelineItem[]
  calls: number
  texts: number
  lastContactAt: number | null
  talkSec: number
  triage: Triage
  attribution: { source: string; campaign: string; adGroup: string; term: string; landing: string } | null
  realtor: string | null
  titleCompany: string | null
  buyer: string | null
  reason: string | null
  archived: boolean
  aiNotes: { summary: string; rapport: string; property: string; motivation: string; timeline: string; price: string; objections: string } | null
}

export interface Stage { id: string; name: string; color: string; showTotal?: boolean }
export interface Pipeline { id: string; name: string; board: 'acq' | 'dispo'; stages: Stage[] }

export interface BoardFilters {
  search: string
  channels: string[]
  vendors: string[]
  owners: string[]
  teams: string[]
  temps: string[]
  tags: string[]
  dealTypes: string[]
  created: { preset: string; from?: number; to?: number } | null
}

export interface SavedFilter { id: string; name: string; shared: boolean; board: 'acq' | 'dispo'; filters: BoardFilters }

export interface CustomFieldDef { id: string; label: string; type: 'text' | 'number' | 'currency' | 'date' | 'select' | 'yesno'; options?: string[]; section: string; info?: string }
export interface CustomSection { id: string; name: string; marker: string | null }

export interface Buyer { id: string; name: string; company: string; phone: string; buyBox: string; maxPrice: number; kind: 'buyer' | 'agent' }
