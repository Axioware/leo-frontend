import type { ColumnRule, LeadFilter, StageAutomation, TimeRule } from '@/types/admin'

export const defaultRule = (): ColumnRule => ({ action: 'keep', campaignId: '', askFirst: false })
export const seedColumnRules = (): Record<string, ColumnRule> => ({
  'a-new': { action: 'campaign', campaignId: 'd1', askFirst: false }, 'a-discovery': { action: 'keep', campaignId: '', askFirst: false }, 'a-contact': { action: 'stop', campaignId: '', askFirst: true },
  'm-new': { action: 'campaign', campaignId: 'd2', askFirst: false }, 'c-offer': { action: 'campaign', campaignId: 'd3', askFirst: false }, 'c-nurture': { action: 'campaign', campaignId: 'd5', askFirst: false },
  'c-unresp': { action: 'campaign', campaignId: 'd6', askFirst: false }, 'x-sold': { action: 'stop', campaignId: '', askFirst: false }, 'x-not-selling': { action: 'stop', campaignId: '', askFirst: false }, 'x-dead': { action: 'stop', campaignId: '', askFirst: false },
})
export const seedStageAutomations = (): StageAutomation[] => [
  { id: 'sa1', stageId: 'a-new', kind: 'task', title: 'Add a task', effect: 'Creates "Call the new lead" due in 5 minutes for the card\'s rep.', enabled: true, fired: 48, lastDays: 1, config: { title: 'Call the new lead', due: '5 minutes' } },
  { id: 'sa2', stageId: 'a-offers', kind: 'alert', title: 'Alert people', effect: 'Alerts the card\'s rep and managers.', enabled: true, fired: 12, lastDays: 3, config: { who: 'Rep, managers' } },
  { id: 'sa3', stageId: 'a-contact', kind: 'call-move', title: 'Move leads here after a call', effect: 'An answered call of 90 seconds or more moves leads here.', enabled: true, fired: 31, lastDays: 1, config: {} },
  { id: 'sa4', stageId: 'd-uc', kind: 'webhook', title: 'Send a webhook', effect: 'Posts moved cards to the demo relay.', enabled: false, fired: 0, lastDays: null, config: { endpoint: 'Ops relay' } },
  { id: 'sa5', stageId: 'd-escrow', kind: 'task', title: 'Add a task', effect: 'Creates "Order title search" for the TC.', enabled: true, fired: 5, lastDays: 9, config: { title: 'Order title search', due: '1 day' } },
]
export const seedTimeRules = (): TimeRule[] => [
  { id: 'tr1', stageId: 'a-new', trigger: 'Speed to lead', threshold: 1, unit: 'minutes', businessOnly: true, actions: ['alert'], recipients: ['Rep', 'Admins', 'Managers'], enabled: true, fired: 4, lastDays: 14 },
  { id: 'tr2', stageId: 'a-offers', trigger: 'Time in column', threshold: 7, unit: 'days', businessOnly: false, actions: ['task'], recipients: ['Rep'], enabled: true, fired: 9, lastDays: 2 },
]
export const timeTriggers = ['Time in column', 'No activity', 'Speed to lead', 'Follow-up overdue']
export const stageAutomationKinds = [
  { kind: 'task', title: 'Add a task', hint: 'A to-do for someone on the deal, with its own due time and reminder.' }, { kind: 'alert', title: 'Alert people', hint: 'A bell alert, plus phone, email or text per each person\'s own settings.' },
  { kind: 'bot', title: 'Turn on a bot', hint: 'Lets the bot text the seller from this column.' }, { kind: 'agent', title: 'Add the listing agent', hint: 'Adds the listing agent as a contact on the deal.' },
  { kind: 'buyer', title: 'Add the buyer, buyer\'s agent and title', hint: 'Collects the people on the other side of the deal.' }, { kind: 'financing', title: 'Ask for the buyer\'s financing and EMD', hint: 'Prompts for how the buyer pays and the deposit.' },
  { kind: 'call-move', title: 'Move leads here after a call', hint: 'An answered call of 90 seconds or more moves leads on earlier columns here.' }, { kind: 'bot-move', title: 'Move leads here after a bot hand-off', hint: 'When the bot hands off, the card lands here.' },
  { kind: 'time', title: 'Time-based rule', hint: 'Acts when a card has waited too long.' }, { kind: 'webhook', title: 'Send a webhook', hint: 'Posts cards moved here, or new leads, to another system or a team chat.' },
  { kind: 'drip', title: 'Start a drip campaign', hint: 'Set on this column under Seller follow-up.' }, { kind: 'own', title: 'Move one of Atlas\'s own here', hint: 'Pick a built-in automation to land on this column.' },
]
export const metricDefs = [
  { key: 'contacted', group: 'Acquisitions', title: 'Contacted', def: 'A lead that has had a real conversation.' }, { key: 'qualified', group: 'Acquisitions', title: 'Qualified', def: 'A motivated seller who fits your buy box.' },
  { key: 'comped', group: 'Acquisitions', title: 'Comped', def: 'Numbers are run and an offer is ready.' }, { key: 'offers', group: 'Acquisitions', title: 'Offers', def: 'An offer has been presented.' }, { key: 'contracts', group: 'Acquisitions', title: 'Contracts', def: 'A signed purchase contract.' },
  { key: 'escrow', group: 'Dispositions', title: 'In Escrow', def: 'A buyer is under contract with title.' }, { key: 'closed', group: 'Dispositions', title: 'Closed', def: 'The deal has closed.' }, { key: 'cancelled', group: 'Dispositions', title: 'Cancelled', def: 'The deal fell apart.' },
  { key: 'stuck', group: 'Dispositions', title: 'Stuck', def: 'The deal is waiting on something.' }, { key: 'market', group: 'Dispositions', title: 'On the market', def: 'The deal is being marketed to buyers.' },
]
export const seedMetrics = (): Record<string, string[]> => ({ contacted: ['a-contact'], qualified: ['a-dd'], comped: ['a-offer-ready'], offers: ['a-offers'], contracts: ['a-uc'], escrow: ['d-escrow'], closed: ['z-closed'], cancelled: ['k-canceled'], stuck: ['k-stuck'], market: ['d-marketing'] })

export const seedLeadFilters = (): LeadFilter[] => [
  { id: 'lf1', name: 'On Market', description: 'Listed with an agent', summary: 'Listed with an agent', enabled: true, landsOn: 'm-new', goesTo: 'rep', qLands: 'a-contact', qGoes: 'rep', qRep: true, qBook: false, dqLands: 'x-dead', dqGoes: 'rep', dqRep: false, dqBook: false, dqNoCall: true, dqDrip: '', netLead: false },
  { id: 'lf2', name: 'Low Equity', description: 'Too little equity for a deal', summary: 'Too little equity for a deal', enabled: true, landsOn: 'a-new', goesTo: 'next', qLands: 'a-contact', qGoes: 'next', qRep: true, qBook: true, dqLands: 'c-nurture', dqGoes: 'rep', dqRep: false, dqBook: false, dqNoCall: false, dqDrip: 'd5', netLead: true },
  { id: 'lf3', name: 'Asking price', description: 'Asking well under value', summary: 'Asking well under value', enabled: true, landsOn: 'a-new', goesTo: 'rep', qLands: 'a-contact', qGoes: 'rep', qRep: false, qBook: false, dqLands: 'x-not-selling', dqGoes: 'rep', dqRep: false, dqBook: false, dqNoCall: false, dqDrip: '', netLead: true },
]
