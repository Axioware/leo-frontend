/**
 * D1a-1: the API-backed Lead Detail page's pure logic: its query key, how a failed read is shown,
 * and how the LeadDetail payload (GET /companies/{cid}/leads/{id}/, LeadDetailSerializer) is
 * presented. Only fields the backend sends are read; nothing is invented or defaulted from demo data.
 *
 * Relative imports only: this module is also loaded by the Node test runner.
 */
import { boardKeys } from './board-view.ts'
import type { CurrentDeal, LeadContactLink, LeadContactPerson, LeadContactPoint, LeadDetail, LeadPropertyLink } from '../types/api/lead.ts'

/** Lead query keys, by company then lead: one company's lead is never served for another. */
export const leadKeys = {
  all: (companyId: string) => ['lead', companyId] as const,
  detail: (companyId: string, leadId: string) => ['lead', companyId, leadId] as const,
  /** D2.4a-1: the lead's team notes (pages). A child of the detail key, but never invalidated with it (writes use exact keys). */
  notes: (companyId: string, leadId: string) => ['lead', companyId, leadId, 'notes'] as const,
}

/** The part of a TanStack QueryClient this module uses (kept structural so it stays testable). */
export interface LeadQueryInvalidator {
  invalidateQueries: (filters: { queryKey: readonly unknown[]; exact: true }) => Promise<void>
}

/**
 * After the server confirmed a move of `leadId` (by its answer, or later by reconciliation): that one
 * lead's cached detail now shows the previous stage and version, so it is marked stale (and read
 * again at once if a Lead Detail page is showing it). Exactly that company's lead: no other lead or
 * company is touched.
 */
export function invalidateLeadAfterMove(client: LeadQueryInvalidator, companyId: string, leadId: string): Promise<void> {
  return client.invalidateQueries({ queryKey: leadKeys.detail(companyId, leadId), exact: true })
}

// --- failures -----------------------------------------------------------------------------------

export type LeadFailure =
  /** 404: deleted, another company's, or outside the member's scope (the backend does not say which). */
  | { kind: 'notFound' }
  /** 403: the member may not view leads. */
  | { kind: 'noAccess' }
  /** 401 after the client's one refresh: the session has ended (the app returns to sign-in). */
  | { kind: 'sessionEnded' }
  /** Anything else: no answer, a server failure, or another refusal. Retryable from the page. */
  | { kind: 'error'; message: string }

const GENERIC = "The lead couldn't be loaded. Check your connection and try again."

/** How a failed lead read is shown. */
export function classifyLeadFailure(error: unknown): LeadFailure {
  const e = error as { status?: unknown; detail?: unknown } | null
  const status = e && typeof e.status === 'number' ? e.status : 0
  if (status === 404) return { kind: 'notFound' }
  if (status === 403) return { kind: 'noAccess' }
  if (status === 401) return { kind: 'sessionEnded' }
  if (status === 0 || status >= 500) return { kind: 'error', message: GENERIC }
  const detail = e && typeof e.detail === 'string' && e.detail.trim() ? e.detail.trim() : GENERIC
  return { kind: 'error', message: detail }
}

/** Only an unanswered request or a server failure is retried automatically, once (as on the boards). */
export function shouldRetryLeadRead(failureCount: number, error: unknown): boolean {
  const status = (error as { status?: unknown } | null)?.status
  return failureCount < 1 && (typeof status !== 'number' || status === 0 || status >= 500)
}

// --- presentation -------------------------------------------------------------------------------

const ACRONYMS: Record<string, string> = { tc: 'TC', va: 'VA', arv: 'ARV', mao: 'MAO', llc: 'LLC' }

/** A backend key in words, sentence case: "sales_rep" -> "Sales rep", "tc" -> "TC", "" -> "". */
export function keyLabel(key: string): string {
  const words = key.split('_').filter(Boolean).map((w) => ACRONYMS[w] ?? w)
  if (words.length === 0) return ''
  const [first, ...rest] = words
  return [ACRONYMS[first.toLowerCase()] ? first : first.charAt(0).toUpperCase() + first.slice(1), ...rest].join(' ')
}

/** A person's display name: first and last name, else the company name, else null. */
export function personName(person: Pick<LeadContactPerson, 'first_name' | 'last_name' | 'company_name'>): string | null {
  const name = [person.first_name, person.last_name].map((s) => (s ?? '').trim()).filter(Boolean).join(' ')
  return name || (person.company_name ?? '').trim() || null
}

/** Contacts in the server's order (position), primary first only when positions tie. */
export function orderedContacts(contacts: readonly LeadContactLink[]): LeadContactLink[] {
  return contacts.map((c, i) => ({ c, i })).sort((a, b) => a.c.position - b.c.position || Number(b.c.is_primary) - Number(a.c.is_primary) || a.i - b.i).map((x) => x.c)
}

/** A contact's phones then emails, each primary first, otherwise in the server's order. */
export function orderedPoints(points: readonly LeadContactPoint[]): LeadContactPoint[] {
  const rank = (p: LeadContactPoint) => (p.kind === 'phone' ? 0 : 1) * 2 + (p.is_primary ? 0 : 1)
  return points.map((p, i) => ({ p, i })).sort((a, b) => rank(a.p) - rank(b.p) || a.i - b.i).map((x) => x.p)
}

/** A property's address on one line ("12 Oak St, Austin, TX 78701"), or null when it has none. */
export function addressLine(property: LeadPropertyLink['property']): string | null {
  const street = (property.street_address ?? '').trim()
  const region = [(property.state ?? '').trim(), (property.postal_code ?? '').trim()].filter(Boolean).join(' ')
  const line = [street, (property.city ?? '').trim(), region].filter(Boolean).join(', ')
  return line || null
}

/** The primary property (else the first), or null. */
export const primaryProperty = (lead: Pick<LeadDetail, 'properties'>): LeadPropertyLink | null =>
  lead.properties.find((p) => p.is_primary) ?? lead.properties[0] ?? null

/** The primary contact (else the first in order), or null. */
export const primaryContact = (lead: Pick<LeadDetail, 'contacts'>): LeadContactLink | null =>
  lead.contacts.find((c) => c.is_primary) ?? orderedContacts(lead.contacts)[0] ?? null

/** The page heading: the primary property's address, else the primary contact's name, else "Lead #N". */
export function leadTitle(lead: Pick<LeadDetail, 'number' | 'properties' | 'contacts'>): string {
  const property = primaryProperty(lead)
  const contact = primaryContact(lead)
  return (property && addressLine(property.property)) || (contact && personName(contact.contact)) || `Lead #${lead.number}`
}

/** The money fields the backend sends, in its order, with their labels. Values are decimal strings or null. */
export const MONEY_FIELDS = [
  ['asking_price', 'Asking price'],
  ['last_offer', 'Last offer'],
  ['arv', 'ARV'],
  ['cash_mao', 'Cash MAO'],
  ['rehab_estimate', 'Rehab estimate'],
  ['novation_mao', 'Novation MAO'],
  ['list_price', 'List price'],
] as const satisfies readonly (readonly [keyof LeadDetail, string])[]

/** "Hot" / "Warm" / "Cold", or null when not set. */
export const temperatureLabel = (t: LeadDetail['temperature']): string | null => (t ? keyLabel(t) : null)

// --- the current Deal (D2.2c-3 H1 read model, D2.2c-4 display) ----------------------------------

const DECIMAL = /^\d+(?:\.\d+)?$/
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const DEAL_STATUSES: readonly string[] = ['open', 'cancelled', 'closed']

/**
 * The lead's current Deal, or null. From D2.3b-1 the backend sends the open deal, otherwise the latest
 * cancelled or closed one [LEO: the latest Deal stays visible], so any of the three statuses is
 * current. An unknown status or a malformed value is never presented.
 */
export function currentDealOf(lead: Pick<LeadDetail, 'current_deal'>): CurrentDeal | null {
  const d = lead.current_deal as unknown
  if (!d || typeof d !== 'object') return null
  const deal = d as CurrentDeal
  return DEAL_STATUSES.includes(deal.status) && typeof deal.id === 'string' && !!deal.deal_type && typeof deal.deal_type.label === 'string' ? deal : null
}

/** The part of a TanStack QueryClient an expense write uses (structural, so it stays testable). */
export interface LeadDetailCache {
  setQueryData: (queryKey: readonly unknown[], data: LeadDetail) => unknown
  invalidateQueries: (filters: { queryKey: readonly unknown[]; exact?: boolean }) => Promise<void>
}

/**
 * D2.3b-2: an expense write answered the full lead detail: it becomes that lead's cached detail (no
 * second read), and the company's board views are marked stale. Only that company's lead is touched.
 */
export function applyLeadWrite(client: LeadDetailCache, companyId: string, leadId: string, lead: LeadDetail): void {
  client.setQueryData(leadKeys.detail(companyId, leadId), lead)
  void client.invalidateQueries({ queryKey: boardKeys.views(companyId) })
}

/** A refused write showed the lead's figures are out of date: read that lead again. */
export function reloadLead(client: LeadDetailCache, companyId: string, leadId: string): Promise<void> {
  return client.invalidateQueries({ queryKey: leadKeys.detail(companyId, leadId), exact: true })
}

/**
 * A "YYYY-MM-DD" date as "Jan 5, 2027", read from the string itself (a calendar date has no time
 * zone: parsing it as a timestamp could show the day before). null or malformed -> null.
 */
export function calendarDate(value: string | null | undefined): string | null {
  const m = typeof value === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null
  if (!m) return null
  const month = Number(m[2])
  const day = Number(m[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  return `${MONTHS[month - 1]} ${day}, ${Number(m[1])}`
}

/** One row of the current Deal: its field (the backend's name), label and value as the server sent it (null: not set). */
export interface DealRow {
  field: keyof CurrentDeal
  label: string
  value: string | null
  kind: 'text' | 'money' | 'date' | 'timestamp'
}

/**
 * What the current Deal card lists, in order. The variant follows the deal's own figures, exactly as
 * the backend stores them: a deal with `listed_at` (Retail Listing [LEO]) shows "Listed at" and
 * "Listing agreement sent on" instead of "Contract price" and "Contract sent on". Nothing is
 * computed or defaulted: a null stays null (shown as "—"). The projected fee is never revenue.
 */
export function dealRows(deal: CurrentDeal): DealRow[] {
  const listing = deal.listed_at !== null && deal.listed_at !== undefined && deal.contract_price === null
  const rows: DealRow[] = [
    { field: 'deal_type', label: 'Deal type', value: deal.deal_type.label, kind: 'text' },
    { field: 'status', label: 'Status', value: keyLabel(deal.status), kind: 'text' },
    listing
      ? { field: 'listed_at', label: 'Listed at', value: deal.listed_at, kind: 'money' }
      : { field: 'contract_price', label: 'Contract price', value: deal.contract_price, kind: 'money' },
    { field: 'projected_fee', label: 'Projected fee', value: deal.projected_fee, kind: 'money' },
    { field: 'scheduled_closing_date', label: 'Scheduled closing date', value: deal.scheduled_closing_date, kind: 'date' },
    listing
      ? { field: 'listing_agreement_sent_on', label: 'Listing agreement sent on', value: deal.listing_agreement_sent_on, kind: 'date' }
      : { field: 'contract_sent_on', label: 'Contract sent on', value: deal.contract_sent_on, kind: 'date' },
    { field: 'opened_at', label: 'Opened', value: deal.opened_at ?? null, kind: 'timestamp' },
  ]
  return rows.map((r) => (r.kind === 'money' && r.value !== null && !DECIMAL.test(r.value) ? { ...r, value: null } : r))
}
