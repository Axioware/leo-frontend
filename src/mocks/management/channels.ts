export interface Vendor {
  name: string
  channel: string
  /** Typical daily ad spend range in dollars; null = no ad spend. */
  spend: [number, number] | null
}

export const channels = ['Google Ads', 'Meta', 'PPL', 'Cold Call', 'Referral', 'Other'] as const
export type Channel = (typeof channels)[number]

export const vendors: Vendor[] = [
  { name: 'Search Brand', channel: 'Google Ads', spend: [60, 140] },
  { name: 'Search Local', channel: 'Google Ads', spend: [50, 120] },
  { name: 'Display Retarget', channel: 'Google Ads', spend: [15, 45] },
  { name: 'Meta Lead Forms', channel: 'Meta', spend: [45, 110] },
  { name: 'Meta Messenger', channel: 'Meta', spend: [20, 60] },
  { name: 'LeadStream', channel: 'PPL', spend: [40, 150] },
  { name: 'HomeSignal', channel: 'PPL', spend: [30, 90] },
  { name: 'ProspectHub', channel: 'PPL', spend: [20, 70] },
  { name: 'In-house Dialer', channel: 'Cold Call', spend: [10, 25] },
  { name: 'Offshore Team', channel: 'Cold Call', spend: [25, 40] },
  { name: 'Agent Referrals', channel: 'Referral', spend: null },
  { name: 'Past Clients', channel: 'Referral', spend: null },
  { name: 'Direct Mail', channel: 'Other', spend: [30, 80] },
  { name: 'Yard Signs', channel: 'Other', spend: [5, 20] },
  { name: 'Organic', channel: 'Other', spend: null },
]

export const vendorsOf = (channel: string) => vendors.filter((v) => v.channel === channel)
export const channelOfVendor = (vendor: string) => vendors.find((v) => v.name === vendor)?.channel ?? 'Other'

/** Relative lead volume per channel. */
export const channelWeights: Record<string, number> = {
  'Google Ads': 28, Meta: 22, PPL: 20, 'Cold Call': 12, Referral: 8, Other: 10,
}
/** Extra conversion odds per channel (multiplier on step probabilities). */
export const channelQuality: Record<string, number> = {
  'Google Ads': 1, Meta: 0.8, PPL: 0.9, 'Cold Call': 0.7, Referral: 1.5, Other: 1.1,
}

export const cameInByOptions = ['Web form', 'Call', 'Text', 'Manual'] as const
