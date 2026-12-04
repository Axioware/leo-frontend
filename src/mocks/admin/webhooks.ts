import { DEMO_NOW } from '@/mocks/now'
import { mulberry32 } from '@/mocks/management/generator'
import type { ApiKey, Delivery, FieldMap, Webform, Webhook } from '@/types/admin'

const D = 86_400_000
const now = DEMO_NOW.getTime()
const fake = (len: number, seed: number, alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789') => { const r = mulberry32(seed); return Array.from({ length: len }, () => alphabet[Math.floor(r() * alphabet.length)]).join('') }
export const fakeUrl = (seed: number) => `https://demo.invalid/v1/ingest/DEMO-${fake(10, seed)}`
export const fakeKey = (seed: number) => `atl_sk_demo_${fake(16, seed)}`
export const fakeHeaderKey = (seed: number) => `demo-hdr-${fake(12, seed)}`

export const apiPermissions = ['read', 'write', 'assign', 'tags', 'contacts', 'drips', 'tasks', 'appointments', 'texts', 'showings', 'spend', 'add_contacts', 'intake', 'retrades', 'goals', 'contact_texts', 'manager_analysis', 'import_leads', 'log_activity']
export const targetFields = ['first_name', 'last_name', 'phone', 'email', 'street', 'city', 'state', 'zip', 'asking_price', 'source', 'utm_source', 'utm_campaign', 'notes', 'company', 'condition']
export const defaultMap = (): FieldMap[] => targetFields.map((t, i) => ({ id: `fm${i}`, incoming: t === 'first_name' ? 'firstName' : t === 'last_name' ? 'lastName' : t, target: t, required: i < 3 }))

export const seedWebhooks = (): Webhook[] => [
  { id: 'wh1', direction: 'in', name: 'Property Leads', status: 'active', action: 'create', url: fakeUrl(11), header: fakeHeaderKey(12), vendor: 'LeadStream', source: 'Landing page', landsIn: 'a-new', fields: defaultMap(), format: 'json', events: [], createdAt: now - 40 * D },
  { id: 'wh2', direction: 'out', name: 'Ops Slack relay', status: 'draft', action: 'create', url: 'https://hooks.demo.invalid/atlas/ops', header: '', vendor: '', source: '', landsIn: '', fields: [], format: 'slack', events: ['Lead created'], createdAt: now - 10 * D },
]
export const seedDeliveries = (): Delivery[] => ['Quinn Marlowe', 'Parker Holt', 'Avery Dunn', 'Reese Calloway', 'Sage Winters'].map((n, i) => ({
  id: `dv${i}`, at: now - (i + 1) * 0.7 * D, webhookId: 'wh1', status: 'Lead created', who: n, phone: `(555) 010-${String(5100 + i)}`, address: `${100 + i} Example Lane`, source: 'google', leadId: `ld_00${10 + i}`,
}))
export const seedApiKeys = (): ApiKey[] => [
  { id: 'k1', name: 'Zap relay', perms: [...apiPermissions].slice(0, 9), secret: fakeKey(21), createdAt: now - 1 * D, by: 'Dana Ruiz', lastUsed: 'just now', revoked: false },
  { id: 'k2', name: 'Reporting export', perms: ['read'], secret: fakeKey(22), createdAt: now - 30 * D, by: 'Alex Morgan', lastUsed: '3d ago', revoked: false },
]
export const seedWebforms = (): Webform[] => []
export const webformFills = ['first_name', 'last_name', 'phone', 'email', 'street', 'city', 'notes']
export const sampleJson = `{\n  "firstName": "Jamie",\n  "lastName": "Rivera",\n  "phone": "(555) 010-0101",\n  "street": "100 Example Lane",\n  "city": "Springfield",\n  "utm_source": "google"\n}`
