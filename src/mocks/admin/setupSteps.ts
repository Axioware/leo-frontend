import type { SetupGroup, SetupStep } from '@/types/admin'

export const phaseNames = ['Account Setup', 'Initial Customization', 'In-Depth Customization']
export const phaseDescriptions = ['Your plan, your business and how you are billed.', 'Your profile, your team, your leads, your lines and going live.', 'Boards, messages, automations, contracts and the finishing touches.']

const g = (id: string, phase: number, title: string, description: string, where: string, to: string): SetupGroup => ({ id, phase, title, description, where, to })
export const setupGroups: SetupGroup[] = [
  g('plan', 1, 'Your Plan', 'Pick the plan and seats.', 'Settings → Billing', '/settings/billing'), g('biz', 1, 'Your Business', 'Who you are, for carriers.', 'Settings → Business', '/settings/business'), g('bill', 1, 'Billing & Texting', 'Payment and texting registration.', 'Settings → Phone System', '/settings/phone-numbers'),
  g('profile', 2, 'Your Profile', 'Your info and hours.', 'Profile', '/profile'), g('team', 2, 'Your Team', 'Invite people and set access.', 'Settings → Team', '/settings/team'), g('leads', 2, 'Where Leads Come From', 'Channels and vendors.', 'Settings → Pipelines', '/settings/channels'),
  g('ai', 2, 'AI Features', 'The bot, notes and reports.', 'Settings → AI', '/settings/ai'), g('phone', 2, 'Phone Lines', 'Numbers and routing.', 'Settings → Phone System', '/settings/phone-numbers'), g('deals', 2, 'Deals Folder / SOPs / Ads', 'Files and playbooks.', 'SOPs', '/sops'), g('live', 2, 'Go Live', 'Final checks before launch.', 'Setup', '/setup'),
  g('old', 3, 'Your Old Leads & Buyers', 'Bring your lists across.', 'Seller Contacts', '/contacts'), g('boards', 3, 'Boards / Stages / Tags', 'Shape the pipeline.', 'Settings → Pipelines', '/settings/channels?s=boards'), g('filter', 3, 'Lead Filtering', 'Route special leads.', 'Automations → Lead Filtering', '/automations/lead-filtering'),
  g('msgs', 3, 'Messages / Drips / the Bot', 'Templates and campaigns.', 'Automations', '/automations/drips'), g('auto', 3, 'Automations', 'What each column sets off.', 'Automations → Pipelines', '/automations/pipelines'), g('contracts', 3, 'Deals & Contracts', 'Contract defaults.', 'Settings → Deals', '/settings/pipeline?s=contracts'),
  g('goals', 3, 'Goals / Coaching / Access', 'Goals and permissions.', 'Reports → Goals', '/reports?s=goals'), g('chat', 3, 'Team Chat & Webhooks', 'Connect your tools.', 'Automations → Webhooks', '/automations/webhooks'),
]
const counts: Record<string, number> = { plan: 2, biz: 4, bill: 3, profile: 3, team: 3, leads: 3, ai: 2, phone: 3, deals: 2, live: 2, old: 2, boards: 2, filter: 2, msgs: 2, auto: 2, contracts: 2, goals: 2, chat: 2 }
const notDone = new Set(['ai-2', 'live-2', 'chat-2'])
const savedFor = new Set(['live-2'])
export const seedSetupSteps = (): SetupStep[] => setupGroups.flatMap((grp) => Array.from({ length: counts[grp.id] }, (_, i): SetupStep => {
  const id = `${grp.id}-${i + 1}`
  return { id, group: grp.id, phase: grp.phase, title: `${grp.title}: step ${i + 1}`, description: `${grp.description} (${i + 1} of ${counts[grp.id]}).`, to: grp.to, done: !notDone.has(id), saved: savedFor.has(id) }
}))
