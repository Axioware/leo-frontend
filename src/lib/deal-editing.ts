/**
 * D2.3b-1: editing the current Deal on the API Lead Detail page: the Acquisitions section (12 fields,
 * one Save [LEO]) and the Dispositions figures (Buyer price, Revenue). Pure logic: the fields and
 * their order, drafts, request bodies (only what changed, with the right versions) and how a failed
 * save is reported.
 *
 *   - Acquisitions: PATCH leads/{id}/acquisitions/. `expected_version` is the lead's;
 *     `deal_expected_version` (the Deal's) is sent only with a Deal field.
 *   - Dispositions: PATCH leads/{id}/deals/{deal_id}/ with the Deal's `expected_version`.
 *   - Under MAO and Profit are the server's calculations: shown, never edited or sent.
 *   - Offer % is stored as entered; nothing here derives it from other figures [LEO].
 *   - The Under contract date never touches the scheduled closing date.
 *
 * Relative imports only: this module is also loaded by the Node test runner.
 */
import { parseAmount } from './deal-expenses.ts'
import { formFor } from './move-forms.ts'
import { toApiError } from '../services/api/errors.ts'
import type { AcquisitionsUpdateRequest, CurrentDeal, DealUpdateRequest, LeadDetail } from '../types/api/lead.ts'
import type { MoveFormOption, MoveFormsResponse } from '../types/api/moveForms.ts'

/** The backend's listing deal type key (apps/deal_settings/deal_types.py LISTING_KEYS). */
const LISTING_KEY = 'retail_listing'

export type AcquisitionKey =
  | 'price' | 'projected_fee' | 'asking_price' | 'last_offer' | 'deal_type' | 'arv'
  | 'cash_mao' | 'rehab_estimate' | 'novation_mao' | 'offer_pct' | 'list_price' | 'under_contract_on'

export type FieldKind = 'money' | 'percent' | 'date' | 'dealType'

/** The Acquisitions fields in LEO's order [LEO]. `price` is contract_price, or listed_at on a listing deal. */
export const ACQUISITION_FIELDS: readonly { key: AcquisitionKey; label: string; kind: FieldKind; owner: 'lead' | 'deal' }[] = [
  { key: 'price', label: 'Under contract price', kind: 'money', owner: 'deal' },
  { key: 'projected_fee', label: 'Projected fee', kind: 'money', owner: 'deal' },
  { key: 'asking_price', label: 'Asking price', kind: 'money', owner: 'lead' },
  { key: 'last_offer', label: 'Last offer', kind: 'money', owner: 'lead' },
  { key: 'deal_type', label: 'Deal type', kind: 'dealType', owner: 'deal' },
  { key: 'arv', label: 'ARV', kind: 'money', owner: 'lead' },
  { key: 'cash_mao', label: 'Cash MAO', kind: 'money', owner: 'lead' },
  { key: 'rehab_estimate', label: 'Rehab costs', kind: 'money', owner: 'lead' },
  { key: 'novation_mao', label: 'Novation MAO', kind: 'money', owner: 'lead' },
  { key: 'offer_pct', label: 'Offer %', kind: 'percent', owner: 'lead' },
  { key: 'list_price', label: 'List price', kind: 'money', owner: 'lead' },
  { key: 'under_contract_on', label: 'Under contract date', kind: 'date', owner: 'deal' },
]

export type DispositionKey = 'buyer_price' | 'revenue'
export const DISPOSITION_FIELDS: readonly { key: DispositionKey; label: string }[] = [
  { key: 'buyer_price', label: 'Buyer price' },
  { key: 'revenue', label: 'Revenue' },
]

// --- deal types ------------------------------------------------------------------------------------

/** A deal type the Acquisitions form offers: id, label and whether it is the listing variant. */
export interface DealTypeChoice { id: string; key: string; label: string; listing: boolean }

/** Whether the deal currently uses the listing variant (listed_at instead of contract_price). */
export const isListingDeal = (deal: Pick<CurrentDeal, 'deal_type'>): boolean => deal.deal_type.key === LISTING_KEY

const isListingOption = (o: MoveFormOption): boolean => (o.listing_fields === true ? true : o.contract_fields === true ? false : o.key === LISTING_KEY)

/**
 * The deal types to choose from: the company's enabled types, in order, as the Under Contract
 * definition lists them (GET move-forms/); the deal's own type is kept first-class even when it is
 * no longer offered (the server allows keeping a disabled type). Without a definition: the deal's
 * own type only.
 */
export function dealTypeChoices(defs: MoveFormsResponse | null | undefined, deal: CurrentDeal): DealTypeChoice[] {
  const field = formFor(defs, 'under_contract')?.fields.find((f) => f.name === 'deal_type')
  const offered = (field?.options ?? []).map((o) => ({ id: o.id, key: o.key, label: o.label, listing: isListingOption(o) }))
  if (offered.some((o) => o.id === deal.deal_type.id)) return offered
  return [{ id: deal.deal_type.id, key: deal.deal_type.key, label: deal.deal_type.label, listing: isListingDeal(deal) }, ...offered]
}

// --- values ----------------------------------------------------------------------------------------

/** A stored decimal as the form shows it: "185000.00" -> "185000", "62.500" -> "62.5"; null -> "". */
export function decimalDraft(value: string | null | undefined): string {
  if (typeof value !== 'string') return ''
  return value.includes('.') ? value.replace(/0+$/, '').replace(/\.$/, '') : value
}

/** Offer % for display: "64.000" -> "64%", "62.500" -> "62.5%"; null or malformed -> null. */
export function percentText(value: string | null | undefined): string | null {
  if (typeof value !== 'string' || !/^-?\d+(?:\.\d+)?$/.test(value)) return null
  return `${decimalDraft(value)}%`
}

type Parsed = { ok: true; value: string | null } | { ok: false; error: string }

/** A money field: empty clears it (null); otherwise the backend's rule (0 or more, 2 decimals, 12 digits). */
export function parseMoney(input: string): Parsed {
  if (input.trim() === '') return { ok: true, value: null }
  const r = parseAmount(input)
  return r.ok ? { ok: true, value: r.value } : { ok: false, error: r.error.replace('Enter an amount.', 'Enter a number.') }
}

/**
 * Offer %: empty clears it; otherwise a number with at most three decimals and six digits before the
 * point (the backend's decimal(9, 3)). No range is enforced: LEO's is unknown [UNK].
 */
export function parseOfferPct(input: string): Parsed {
  const t = input.trim().replace(/%$/, '').trim()
  if (t === '') return { ok: true, value: null }
  const m = /^(-?)(\d*)(?:\.(\d*))?$/.exec(t)
  if (!m || (m[2] === '' && (m[3] ?? '') === '')) return { ok: false, error: 'Enter the percentage as a number, like 64 or 62.5.' }
  const frac = m[3] ?? ''
  if (frac.length > 3) return { ok: false, error: 'Use at most three decimal places.' }
  const whole = (m[2] || '0').replace(/^0+(?=\d)/, '')
  if (whole.length > 6) return { ok: false, error: 'The percentage is too large.' }
  const value = `${whole}.${frac.padEnd(3, '0')}`
  return { ok: true, value: m[1] && /[1-9]/.test(value) ? `-${value}` : value }
}

/** A date field ("YYYY-MM-DD" from a date input): empty clears it. */
export function parseDate(input: string): Parsed {
  const t = input.trim()
  if (t === '') return { ok: true, value: null }
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? { ok: true, value: t } : { ok: false, error: 'Enter a date.' }
}

/** The stored value of an Acquisitions field (the price follows the deal's variant). */
export function acquisitionValue(lead: LeadDetail, deal: CurrentDeal, key: AcquisitionKey): string | null {
  switch (key) {
    case 'price': return isListingDeal(deal) ? deal.listed_at : deal.contract_price
    case 'projected_fee': return deal.projected_fee
    case 'deal_type': return deal.deal_type.id
    case 'under_contract_on': return deal.under_contract_on ?? null
    case 'offer_pct': return lead.offer_pct ?? null
    default: return lead[key]
  }
}

// --- Acquisitions ----------------------------------------------------------------------------------

export type AcquisitionsDraft = Record<AcquisitionKey, string>

/** The form's starting values, from the lead and its Deal as last read. */
export function acquisitionsDraftOf(lead: LeadDetail, deal: CurrentDeal): AcquisitionsDraft {
  const draft = {} as AcquisitionsDraft
  for (const f of ACQUISITION_FIELDS) {
    const v = acquisitionValue(lead, deal, f.key)
    draft[f.key] = f.kind === 'money' || f.kind === 'percent' ? decimalDraft(v) : (v ?? '')
  }
  return draft
}

export type FieldErrors<K extends string> = Partial<Record<K, string>>

const parserOf = (kind: FieldKind) => (kind === 'money' ? parseMoney : kind === 'percent' ? parseOfferPct : kind === 'date' ? parseDate : (s: string): Parsed => ({ ok: true, value: s }))

/**
 * The Acquisitions PATCH body: the lead's version, plus only the fields that differ from what was
 * read (and the Deal's version when any Deal field is among them). null when nothing changed.
 *
 * The price goes to the variant of the type being saved: with a change to or from Retail Listing the
 * server first moves the stored price to the new variant, so an untouched price is not sent at all.
 */
export function acquisitionsBody(
  lead: LeadDetail, deal: CurrentDeal, draft: AcquisitionsDraft, choices: readonly DealTypeChoice[],
): { ok: true; body: AcquisitionsUpdateRequest | null } | { ok: false; errors: FieldErrors<AcquisitionKey> } {
  const errors: FieldErrors<AcquisitionKey> = {}
  const body: AcquisitionsUpdateRequest = { expected_version: lead.version }
  let dealField = false
  const chosen = choices.find((c) => c.id === draft.deal_type)
  const listing = chosen ? chosen.listing : isListingDeal(deal)
  for (const f of ACQUISITION_FIELDS) {
    const parsed = parserOf(f.kind)(draft[f.key])
    if (!parsed.ok) { errors[f.key] = parsed.error; continue }
    if (parsed.value === acquisitionValue(lead, deal, f.key)) continue
    if (f.key === 'deal_type') {
      if (!parsed.value) { errors.deal_type = 'Choose a deal type.'; continue }
      body.deal_type = parsed.value
    } else if (f.key === 'price') {
      body[listing ? 'listed_at' : 'contract_price'] = parsed.value
    } else {
      (body as unknown as Record<string, string | null>)[f.key] = parsed.value
    }
    if (f.owner === 'deal') dealField = true
  }
  if (Object.keys(errors).length) return { ok: false, errors }
  if (dealField) body.deal_expected_version = deal.version
  return { ok: true, body: Object.keys(body).length === 1 ? null : body }
}

// --- the editing session's baseline -----------------------------------------------------------------
//
// A form's draft starts from the lead as it was when editing began; meanwhile an unrelated write (a
// tag, an expense) can replace the cached lead with the server's latest, including someone else's
// change to a field of this form. The body is built against that latest lead with its latest
// version, so without a check the draft's old value of that field would be sent and silently undo the
// other person's change (the version check cannot catch it). The baseline is a frozen copy of the
// form's own fields at the start; before a save, the latest lead's values of those fields must still
// equal it, otherwise the save is refused (a conflict). Fields outside the form (tags, notes, the
// lead's stage, expenses...) are not compared: a change there never blocks a save.

/** The stored values of a form's own fields when editing began (and the deal they belong to). Frozen. */
export interface Baseline<K extends string> {
  readonly dealId: string
  readonly values: Readonly<Record<K, string | null>>
}

/** Two stored values of one field are the same: null and "" alike; decimals ignoring trailing zeros ("185000" = "185000.00"). */
function sameStored(kind: FieldKind, a: string | null | undefined, b: string | null | undefined): boolean {
  const x = a ?? ''
  const y = b ?? ''
  if (kind === 'money' || kind === 'percent') return decimalDraft(x) === decimalDraft(y)
  return x === y
}

const freeze = <K extends string>(dealId: string, values: Record<K, string | null>): Baseline<K> =>
  Object.freeze({ dealId, values: Object.freeze({ ...values }) })

export function acquisitionsBaselineOf(lead: LeadDetail, deal: CurrentDeal): Baseline<AcquisitionKey> {
  const values = {} as Record<AcquisitionKey, string | null>
  for (const f of ACQUISITION_FIELDS) values[f.key] = acquisitionValue(lead, deal, f.key)
  return freeze(deal.id, values)
}

/**
 * The Acquisitions fields whose stored value differs now from the baseline (all of them when the
 * current deal is another one). Empty: nothing of this form changed since editing began.
 */
export function acquisitionsChangedSince(baseline: Baseline<AcquisitionKey>, lead: LeadDetail, deal: CurrentDeal): AcquisitionKey[] {
  if (deal.id !== baseline.dealId) return ACQUISITION_FIELDS.map((f) => f.key)
  return ACQUISITION_FIELDS.filter((f) => !sameStored(f.kind, baseline.values[f.key], acquisitionValue(lead, deal, f.key))).map((f) => f.key)
}

export function dispositionsBaselineOf(deal: CurrentDeal): Baseline<DispositionKey> {
  return freeze(deal.id, { buyer_price: deal.buyer_price ?? null, revenue: deal.revenue ?? null })
}

/** The Dispositions figures that differ now from the baseline (both when the current deal is another one). */
export function dispositionsChangedSince(baseline: Baseline<DispositionKey>, deal: CurrentDeal): DispositionKey[] {
  if (deal.id !== baseline.dealId) return DISPOSITION_FIELDS.map((f) => f.key)
  return DISPOSITION_FIELDS.filter((f) => !sameStored('money', baseline.values[f.key], deal[f.key])).map((f) => f.key)
}

/** The message a refused (conflicting) save shows. */
export const EDIT_CONFLICT_MESSAGE = 'This deal changed while you were editing. Reload it before saving.'

// --- Dispositions ----------------------------------------------------------------------------------

export type DispositionsDraft = Record<DispositionKey, string>

export const dispositionsDraftOf = (deal: CurrentDeal): DispositionsDraft => ({
  buyer_price: decimalDraft(deal.buyer_price), revenue: decimalDraft(deal.revenue),
})

/** The Deal PATCH body: the Deal's version plus the changed figures; null when nothing changed. */
export function dispositionsBody(deal: CurrentDeal, draft: DispositionsDraft):
  { ok: true; body: DealUpdateRequest | null } | { ok: false; errors: FieldErrors<DispositionKey> } {
  const errors: FieldErrors<DispositionKey> = {}
  const body: DealUpdateRequest = { expected_version: deal.version as number }
  for (const f of DISPOSITION_FIELDS) {
    const parsed = parseMoney(draft[f.key])
    if (!parsed.ok) { errors[f.key] = parsed.error; continue }
    if (parsed.value !== (deal[f.key] ?? null)) body[f.key] = parsed.value
  }
  if (Object.keys(errors).length) return { ok: false, errors }
  return { ok: true, body: Object.keys(body).length === 1 ? null : body }
}

/** Whether the deal can be edited here: the backend sends its version (D2.3b-1 or later). */
export const dealEditable = (deal: CurrentDeal): boolean => typeof deal.version === 'number'

// --- failures --------------------------------------------------------------------------------------

/** A failed save: the message, whether the lead must be read again, and messages for the form fields. */
export interface DealEditFailure {
  message: string
  reload: boolean
  fields?: Record<string, string>
}

const FIELD_CODE_MESSAGES: Record<string, string> = {
  not_allowed: 'This field doesn’t apply to the chosen deal type.',
  option_not_found: 'That deal type is no longer available.',
  option_disabled: 'That deal type is turned off.',
}

/** Field messages from `fields`: DRF strings, or deal_edit_invalid's [{code}]. Price fields map to "price". */
function fieldMessages(fields: Record<string, unknown> | undefined): Record<string, string> | undefined {
  if (!fields) return undefined
  const out: Record<string, string> = {}
  for (const [name, value] of Object.entries(fields)) {
    const first = Array.isArray(value) ? value[0] : value
    const text = typeof first === 'string' ? first
      : first && typeof first === 'object' && typeof (first as { code?: unknown }).code === 'string'
        ? FIELD_CODE_MESSAGES[(first as { code: string }).code] ?? 'This value can’t be saved.'
        : undefined
    if (text) out[name === 'contract_price' || name === 'listed_at' ? 'price' : name] = text
  }
  return Object.keys(out).length ? out : undefined
}

export function classifyDealEditFailure(error: unknown): DealEditFailure {
  const e = toApiError(error)
  switch (e.code) {
    case 'version_conflict':
      return { message: 'This lead was changed by someone else. The latest figures are shown; try again.', reload: true }
    case 'deal_version_conflict':
      return { message: 'This deal was changed by someone else. The latest figures are shown; try again.', reload: true }
    case 'deal_not_current':
      return { message: 'This deal is no longer the lead’s current deal. The lead has been reloaded.', reload: true }
    case 'no_deal':
    case 'deal_not_found':
      return { message: 'This lead has no deal any more. The lead has been reloaded.', reload: true }
    case 'lead_not_found':
      return { message: 'This lead no longer exists.', reload: true }
    case 'not_authorized':
      return { message: 'You don’t have permission to edit this lead.', reload: false }
    case 'company_suspended':
      return { message: e.detail, reload: false }
    default:
      break
  }
  if (e.status === 400) {
    const fields = fieldMessages(e.fields)
    return { message: fields ? 'Check the highlighted fields.' : e.detail, reload: false, ...(fields ? { fields } : {}) }
  }
  if (e.status === 403) return { message: 'You don’t have permission to edit this lead.', reload: false }
  if (e.status === 404) return { message: 'Not found. The lead has been reloaded.', reload: true }
  if (e.status === 409) return { message: e.detail, reload: true }
  return { message: e.detail, reload: false }
}
