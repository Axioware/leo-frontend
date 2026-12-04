/* ------------------------------ Automations ------------------------------ */
export interface MsgTemplate { id: string; name: string; channel: 'sms' | 'email'; desk: string; subject: string; body: string; attachment: string | null }
export interface NoteTemplate { id: string; name: string; prompt: string }
export interface TaskTemplate { id: string; title: string; dueValue: number; dueUnit: 'minutes' | 'hours' | 'days'; assignee: string; notes: string }

export type DripActionType = 'sms' | 'email' | 'task' | 'campaign' | 'move'
export interface DripAction { id: string; type: DripActionType; text: string; subject: string; title: string; dueValue: number; assignee: string; campaignId: string; stageId: string }
export type TimeUnit = 'minutes' | 'hours' | 'days'
export interface DripStep { id: string; delayValue: number; delayUnit: TimeUnit; actions: DripAction[] }
export interface Drip {
  id: string; name: string; stageId: string; active: boolean; stopOnReply: boolean; useBotOpener: boolean; loopDays: number
  hoursOverride: { start: string; end: string } | null; daysOverride: string[] | null; sendImmediately: boolean; textsFrom: string; emailsFrom: 'rep' | 'fixed'
  steps: DripStep[]; leadCount: number
}
export type ColumnAction = 'campaign' | 'keep' | 'stop'
export interface ColumnRule { action: ColumnAction; campaignId: string; askFirst: boolean }
export interface StageAutomation { id: string; stageId: string; kind: string; title: string; effect: string; enabled: boolean; fired: number; lastDays: number | null; config: Record<string, string> }
export interface TimeRule { id: string; stageId: string; trigger: string; threshold: number; unit: TimeUnit; businessOnly: boolean; actions: string[]; recipients: string[]; enabled: boolean; fired: number; lastDays: number | null }
export interface LeadFilter {
  id: string; name: string; description: string; summary: string; enabled: boolean; landsOn: string; goesTo: string
  qLands: string; qGoes: string; qRep: boolean; qBook: boolean; dqLands: string; dqGoes: string; dqRep: boolean; dqBook: boolean; dqNoCall: boolean; dqDrip: string; netLead: boolean
}
export interface FieldMap { id: string; incoming: string; target: string; required: boolean }
export interface Webhook {
  id: string; direction: 'in' | 'out'; name: string; status: 'draft' | 'active' | 'paused'; action: 'create' | 'add' | 'dispo'; url: string; header: string
  vendor: string; source: string; landsIn: string; fields: FieldMap[]; format: 'json' | 'discord' | 'slack' | 'gchat'; events: string[]; createdAt: number
}
export interface Delivery { id: string; at: number; webhookId: string; status: string; who: string; phone: string; address: string; source: string; leadId: string | null }
export interface ApiKey { id: string; name: string; perms: string[]; secret: string; createdAt: number; by: string; lastUsed: string; revoked: boolean }
export interface WebformQuestion { id: string; label: string; type: 'text' | 'phone' | 'email' | 'address' | 'select' | 'textarea' | 'consent'; fills: string }
export interface Webform { id: string; name: string; title: string; description: string; questions: WebformQuestion[]; vendor: string; source: string; thanks: string; active: boolean; link: string }

/* ------------------------------ Team / settings ------------------------------ */
export type AccessLevel = 'admin' | 'user' | 'readonly'
export interface Member { id: string; name: string; email: string; roles: string[]; access: AccessLevel; ownOnly: boolean; phone: string | null; lastLogin: string; pages: string[]; desks: string[]; teamId: string | null; self?: boolean }
export interface TeamGroup { id: string; name: string }
export interface Invite { id: string; email: string; access: AccessLevel; roles: string[]; sentAt: number; link: string }
export interface Distribution { mode: 'round' | 'weighted' | 'open'; order: string[]; enabled: Record<string, boolean>; weights: Record<string, number>; smart: boolean; teamsRR: boolean; callIn: Record<string, boolean>; defaults: { underwriter: string; dispo: string; tc: string } }
export interface Vendor { id: string; name: string; channel: string; active: boolean; hasLine: boolean; sources: { id: string; name: string; active: boolean }[] }
export interface PhoneNumber { id: string; number: string; label: string; group: 'vendor' | 'bot' | 'member' | 'parked'; vendor: string; ringsFirst: string; then: string; ringSeconds: number; voicemailAfter: number; records: boolean; greeting: string }
export interface Plan { id: 'solo' | 'pro' | 'enterprise'; name: string; seats: number; monthly: number; blurb: string }
export interface Ticket { id: string; category: string; severity: string; subject: string; body: string; shots: string[]; status: 'open' | 'answered' | 'closed'; at: number }
export interface ImportRecord { id: string; at: number; who: string; email: string; ip: string; into: string; from: string; file: string; records: string }

/* ------------------------------ AI ------------------------------ */
export interface Bot { id: string; name: string; isDefault: boolean; on: boolean; textsFrom: string; hours: 'any' | 'after' | 'business'; qualify: string; greet: boolean; officeClock: 'after' | 'any' | 'business'; sellerClock: 'any' | 'day'; openers: string[]; context: string; nudges: 0 | 1 | 2; nudgeAfter: string; unowned: 'next' | 'team'; onMarket: string; lowEquity: string; checkBack: boolean; stages: string[] }
export interface Review { id: string; name: string; description: string; version: number; criteria: { id: string; label: string; weight: number }[]; scripts: string[]; history: { version: number; at: number; note: string }[] }

/* ------------------------------ Setup / profile / notifications ------------------------------ */
export interface SetupStep { id: string; group: string; phase: number; title: string; description: string; to: string; done: boolean; saved: boolean }
export interface SetupGroup { id: string; phase: number; title: string; description: string; where: string; to: string }
export interface NotificationEvent { id: string; tab: string; title: string; description: string; goesTo: string; channels: { app: boolean | null; email: boolean | null; sms: boolean | null } }
