import { DEMO_NOW } from '@/mocks/now'
import type { ImportRecord, Plan, PhoneNumber, Ticket, Vendor } from '@/types/admin'

const D = 86_400_000
const now = DEMO_NOW.getTime()
const pn = (id: string, number: string, label: string, group: PhoneNumber['group'], vendor: string, first: string, then = 'Voicemail'): PhoneNumber => ({ id, number, label, group, vendor, ringsFirst: first, then, ringSeconds: 20, voicemailAfter: 45, records: true, greeting: 'Default' })
export const seedNumbers = (): PhoneNumber[] => [
  pn('line-leads', '(949) 555-0143', 'Property Leads', 'vendor', 'LeadStream', 'Acquisitions rotation'), pn('line-rei', '(949) 555-0145', 'REI Transfer', 'vendor', 'HomeSignal', 'Acquisitions rotation'),
  pn('line-bot', '(949) 555-0144', 'Bot, Drip & Dialer line', 'bot', '', 'Bot'), pn('line-blake', '(949) 555-0142', "Blake's line", 'member', '', 'Blake Foster'),
  ...['Jordan Hayes', 'Priya Nair', 'Marcus Lee', 'Alex Morgan', 'Sam Carter', 'Riley Quinn', 'Morgan Ellis'].map((n, i) => pn(`pn${i}`, `(949) 555-01${50 + i}`, `${n.split(' ')[0]}'s line`, 'member', '', n)),
  pn('pn_parked', '(949) 555-0199', 'Old marketing line', 'parked', '', 'Nobody'),
]
export const stateList = ['AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY']
export const channelList = ['Google Ads', 'Meta', 'PPL', 'Cold Call', 'Referral', 'Direct Mail', 'Yard Signs', 'Organic', 'SEO', 'Radio', 'TV', 'Billboard', 'Text Blast', 'Door Knock', 'Driving for Dollars', 'Lists', 'Bandit Signs']
const v = (id: string, name: string, channel: string, hasLine: boolean, active = true): Vendor => ({ id, name, channel, active, hasLine, sources: id === 'v1' ? [{ id: 's1', name: 'Web form', active: true }, { id: 's2', name: 'Call-in', active: false }] : [] })
export const seedVendors = (): Vendor[] => [v('v1', 'LeadStream', 'PPL', true), v('v2', 'HomeSignal', 'PPL', true), v('v3', 'Search Brand', 'Google Ads', false), v('v4', 'Meta Lead Forms', 'Meta', false), v('v5', 'Direct Mail Q4', 'Direct Mail', false), v('v6', 'Agent Referrals', 'Referral', true), v('v7', 'In-house Dialer', 'Cold Call', true, false), v('v8', 'Yard Signs', 'Yard Signs', false)]
export const plans: Plan[] = [
  { id: 'solo', name: 'Solo', seats: 1, monthly: 399, blurb: '1 user' }, { id: 'pro', name: 'Pro', seats: 9, monthly: 599, blurb: 'Up to 9 users' }, { id: 'enterprise', name: 'Enterprise', seats: 14, monthly: 999, blurb: '10–14 users. Each user past 14 is $99/mo' },
]
export const seedImports = (): ImportRecord[] => Array.from({ length: 8 }, (_, i) => ({ id: `im${i}`, at: now - (i + 1) * 6 * D, who: ['Alex Morgan', 'Morgan Ellis'][i % 2], email: `${['alex', 'morgan'][i % 2]}@example.invalid`, ip: `192.0.2.${10 + i}`, into: 'Seller Contacts', from: ['File', 'Provider A', 'File'][i % 3], file: `leads-batch-${i + 1}.csv`, records: `${41 - i} of 41` }))
export const seedOptOuts = () => [
  { id: 'o1', value: '(555) 010-0911', at: now - 2 * D, source: 'Replied STOP' }, { id: 'o2', value: 'optout@example.invalid', at: now - 8 * D, source: 'Unsubscribe link' }, { id: 'o3', value: '(555) 010-0912', at: now - 15 * D, source: 'Added by admin' },
]
export const certificationWording = [
  { id: 'c1', version: 'v3', date: 'Nov 1, 2026', text: 'I confirm I have permission to contact the people in this file by phone and text, and that I will honor every opt-out.' },
  { id: 'c2', version: 'v2', date: 'Jun 1, 2026', text: 'I confirm the people in this file consented to be contacted about selling their property.' },
]
export const seedTickets = (): Ticket[] => []
export const supportCategories = [['broken', 'Something is broken', 'Tell us what you expected and what happened.'], ['how', 'How do I…?', 'We will point you to the right screen.'], ['billing', 'Billing or my plan', 'Questions about charges and seats.'], ['port', 'Port phone numbers', 'Move numbers in from another carrier.'], ['idea', 'A request or an idea', 'What would make Atlas better for you?'], ['other', 'Something else', 'Anything that does not fit above.']] as const
export const seedPayments = () => [
  { id: 'p1', at: now - 2 * D, kind: 'Plan', desc: 'Pro, monthly', amount: -599 }, { id: 'p2', at: now - 9 * D, kind: 'Credit', desc: 'Auto-reload', amount: -50 }, { id: 'p3', at: now - 32 * D, kind: 'Plan', desc: 'Pro, monthly', amount: -599 }, { id: 'p4', at: now - 40 * D, kind: 'Credit', desc: 'Calls and texts used', amount: 50 },
]
