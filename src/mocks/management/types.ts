export type DealStatus = 'under-contract' | 'escrow' | 'stuck' | 'closed' | 'cancelled'

export interface Deal {
  leadId: string
  dispoRepId: string
  tcId: string
  stage: string
  dealType: string | null
  status: DealStatus
  contractAt: number
  escrowAt: number | null
  closeDate: number
  closedAt: number | null
  cancelledAt: number | null
  cancelReason: string | null
  fee: number
}

export interface Lead {
  id: string
  createdAt: number
  name: string
  address: string
  city: string
  state: string
  phone: string
  email: string
  channel: string
  vendor: string
  team: string
  repId: string | null
  cameInBy: string
  rotation: string | null
  excluded: boolean
  archived: boolean
  stage: string
  deathReason: string | null
  coldReason: string | null
  firstTouchMin: number | null
  contactedAt: number | null
  qualifiedAt: number | null
  offerAt: number | null
  sentAt: number | null
  contractAt: number | null
  askingPrice: number
  motivation: number
  /** Dollars under MAO on the signed contract (0 when not under MAO). */
  underMao: number
  deal: Deal | null
  inspection: string | null
  occupancy: string | null
  condition: string | null
  notes: string
  campaign: string
}

export interface SpendRow {
  date: number
  channel: string
  vendor: string
  spend: number
  impressions: number
  clicks: number
  conversions: number
}

export interface ActivityRow {
  repId: string
  date: number
  dials: number
  calls: number
  inbound: number
  talkSec: number
  voicemails: number
  texts: number
  emails: number
}

export interface CallReview {
  id: string
  repId: string
  leadId: string
  at: number
  durationSec: number
  kind: string
  overview: string
  criteria: { name: string; score: number; comment: string }[]
}

export interface Dataset {
  leads: Lead[]
  spend: SpendRow[]
  activity: ActivityRow[]
  reviews: CallReview[]
}
