import { BadgeDollarSign, BriefcaseBusiness, Cable, Globe, Handshake, LifeBuoy, PhoneCall, ShieldCheck, Users, Workflow, type LucideIcon } from 'lucide-react'
import type { SubNavItem } from '@/components/admin/SubNav'

export type SettingsTab = 'business' | 'website' | 'team' | 'channels' | 'pipeline' | 'phone-numbers' | 'connections' | 'compliance' | 'billing' | 'support'
export const settingsTabs: { id: SettingsTab; label: string; icon: LucideIcon }[] = [
  { id: 'business', label: 'Business', icon: BriefcaseBusiness }, { id: 'website', label: 'Website', icon: Globe }, { id: 'team', label: 'Team', icon: Users }, { id: 'channels', label: 'Pipelines', icon: Workflow },
  { id: 'pipeline', label: 'Deals', icon: Handshake }, { id: 'phone-numbers', label: 'Phone System', icon: PhoneCall }, { id: 'connections', label: 'Connections', icon: Cable }, { id: 'compliance', label: 'Compliance', icon: ShieldCheck },
  { id: 'billing', label: 'Billing', icon: BadgeDollarSign }, { id: 'support', label: 'Support', icon: LifeBuoy },
]
const i = (id: string, title: string, subtitle?: string, right?: string): SubNavItem => ({ id, title, subtitle, right })
export const settingsSubs: Partial<Record<SettingsTab, SubNavItem[]>> = {
  business: [i('info', 'Business Information', 'Who you are, for carriers'), i('texts', 'Name in Texts', 'What texts call you'), i('logo', 'Logo', 'Leaderboard and contracts'), i('hours', 'Hours & Time Zone', 'When Atlas books and texts'), i('links', 'BBB & Google Links', 'Sent when a seller asks'), i('wizard', 'Setup Wizard', 'Run setup again')],
  website: ['Overview', 'Look', 'Words', 'Contact', 'Leads', 'Lead delivery', 'Tracking', 'Domain', 'Preview'].map((t) => i(t.toLowerCase().replace(' ', '-'), t)),
  team: [i('members', 'Members'), i('teams', 'Teams'), i('distribution', 'Lead Distribution'), i('invites', 'Pending Invites')],
  channels: [i('channels', 'Channels & Vendors'), i('boards', 'Boards & Stages'), i('tags', 'Lead Tags'), i('details', 'Additional Details')],
  pipeline: [i('deal-types', 'Deal Types'), i('dead-reasons', 'Dead & Cold Reasons'), i('offer-calculator', 'Offer Calculator'), i('tc-checklists', 'TC Checklists'), i('files', 'Files'), i('deal-pages', 'Deal Pages'), i('contracts', 'Contracts')],
  'phone-numbers': [i('sellers-see', 'What Sellers See'), i('numbers', 'Your Numbers'), i('calls-at-once', 'Calls at once'), i('call-flows', 'Call Flows', undefined, 'BETA'), i('trust', 'Trust Center and A2P'), i('voicemail', 'Voicemail'), i('blocked', 'Blocked Numbers')],
  compliance: [i('imports', 'Imports'), i('messaging', 'Automated Messaging'), i('policies', 'Website Policies'), i('opt-outs', 'Opt-outs'), i('wording', 'Certification Wording')],
  billing: [i('plan', 'Plan'), i('credit', 'Usage Credit'), i('history', 'History')],
  support: [i('new', 'New Ticket'), i('open', 'Open'), i('closed', 'Closed')],
}
export const defaultSub: Record<SettingsTab, string> = { business: 'info', website: 'overview', team: 'members', channels: 'channels', pipeline: 'deal-types', 'phone-numbers': 'numbers', connections: '', compliance: 'imports', billing: 'plan', support: 'new' }
export const tabSubtitles: Partial<Record<SettingsTab, string>> = { 'phone-numbers': 'Buy and route your numbers, and register your business for texting', billing: 'Your plan, your calling credit, and every payment' }
