/**
 * Lead payloads (LEO backend L1a / L1b-1, /api/v1/companies/{company_id}/leads/...). Field names
 * are exactly what the API sends. Sources in the backend:
 *   move request   apps/leads/serializers.py  LeadMoveSerializer (views.LeadMoveView)
 *   lead detail    apps/leads/serializers.py  LeadDetailSerializer (GET leads/{id}/ and every
 *                                             lead mutation's 200 answer, including move)
 *   move refusal   apps/leads/serializers.py  MoveBlockedSerializer (apps/leads/gates.py)
 *
 * A lead detail is NOT a board card: it has no `name`, `phone` or `address` (those are the board
 * card's summaries of the primary contact and property), and it carries the contacts, properties,
 * every money field and `created_by_id` instead.
 */
import type { ApiKeyedRef, ApiRef, ApiSeat, ApiTagRef, ApiTemperature } from './board.ts'

/**
 * POST leads/{lead_id}/move/ (LeadMoveSerializer). Unknown fields are refused by the backend.
 * `board` is the TARGET board and `stage` must be one of its stages.
 */
export interface MoveLeadRequest {
  /** The lead's version as last read; a stale one is 409 version_conflict. */
  expected_version: number
  board: string
  stage: string
  /**
   * Optional (≤ 200 characters, trimmed; the backend default is ""). Stored on the stage-history
   * row and the stage_changed event. Not sent by the board's drag-and-drop (D2.2), and never sent
   * with a `form` (the backend refuses that: 400 reason_not_allowed).
   */
  reason?: string
  /**
   * D2.2c: the gate's form, for a move into a supported gate (backend move_gates.FORM_FIELDS). The
   * server computes the gate from the destination and checks `form.gate` against it.
   */
  form?: MoveFormSubmission
  /**
   * D2.2c: a client UUID identifying this submission (allowed only with a `form`). The same id with
   * the same lead, actor and payload replays the original success; anything else is
   * 409 request_id_conflict.
   */
  request_id?: string
}

/**
 * A gated move's form (backend move_gates.FORM_FIELDS). Ids are option ids from GET move-forms/.
 *   cold            {gate, reason}
 *   dead            {gate, reason, note?}
 *   cancelled       {gate, category, reason (null when the category has no enabled reasons), note?}
 *   under_contract  the hand-off (D2.2c-3 H3): {gate, deal_type, projected_fee, tc} and, by the deal
 *                   type's variant, contract_price (+ contract_sent_on?) or listed_at
 *                   (+ listing_agreement_sent_on?); dispo (required except for a listing type),
 *                   scheduled_closing_date?, note?. Amounts are decimal strings, dates "YYYY-MM-DD",
 *                   dispo / tc membership ids. A field of the other variant is never sent (not_allowed).
 */
export type MoveFormSubmission =
  | { gate: 'cold'; reason: string }
  | { gate: 'dead'; reason: string; note?: string }
  | { gate: 'cancelled'; category: string; reason: string | null; note?: string }
  | HandoffSubmission

/** The Under Contract hand-off form (backend move_gates FORM_FIELDS["under_contract"]). */
export interface HandoffSubmission {
  gate: 'under_contract'
  deal_type: string
  contract_price?: string
  listed_at?: string
  projected_fee: string
  scheduled_closing_date?: string
  contract_sent_on?: string
  listing_agreement_sent_on?: string
  dispo?: string
  tc: string
  note?: string
}

/** The current Deal's type (CurrentDealTypeSerializer): the label is the company's, the key stable. */
export interface CurrentDealType {
  id: string
  key: string
  label: string
}

/**
 * The lead's open Deal (CurrentDealSerializer, D2.2c-3 H1), or null. The backend sends only the
 * OPEN deal here: cancelled and closed deals are history, never current. Money fields are decimal
 * strings ("185000.00") or null; dates "YYYY-MM-DD" or null; `opened_at` an ISO timestamp.
 * `projected_fee` is the projected fee, not revenue.
 */
export interface CurrentDeal {
  id: string
  deal_type: CurrentDealType
  status: 'open' | 'cancelled' | 'closed'
  contract_price: string | null
  listed_at: string | null
  projected_fee: string | null
  scheduled_closing_date: string | null
  contract_sent_on: string | null
  listing_agreement_sent_on: string | null
  opened_at: string
}

/**
 * A refused move's gate (409 move_form_unavailable / pre_operation_hold_off / move_form_required /
 * gate_mismatch): what the form would need. `supported` is sent with move_form_required and with a
 * gate_mismatch that names the server's gate.
 */
export interface MoveGate {
  key: string
  requires: string[]
  supported?: boolean
}

/** One phone number or email of a contact (ContactPointSerializer). */
export interface LeadContactPoint {
  id: string
  kind: 'phone' | 'email'
  value: string
  label: string
  is_primary: boolean
  do_not_disturb: boolean
}

/** The shared person (ContactSerializer). `version` guards person-level edits. */
export interface LeadContactPerson {
  id: string
  version: number
  kind: string
  first_name: string
  last_name: string
  company_name: string
  notes: string
  points: LeadContactPoint[]
}

/** One person on this deal (LeadContactSerializer). */
export interface LeadContactLink {
  id: string
  role: string
  side: string
  label: string
  is_primary: boolean
  position: number
  contact: LeadContactPerson
}

/**
 * A property (PropertySerializer: every Property column except `company`). Only the address
 * fields are typed here, because nothing in the frontend reads the others yet; the rest are present
 * in the payload under their backend names and must not be assumed to have any other shape.
 */
export interface LeadPropertyRecord {
  id: string
  street_address: string
  city: string
  state: string
  postal_code: string
  readonly [field: string]: unknown
}

/** One property on this deal (LeadPropertySerializer). */
export interface LeadPropertyLink {
  id: string
  is_primary: boolean
  property: LeadPropertyRecord
}

/** GET leads/{lead_id}/ and the 200 answer of POST leads/{lead_id}/move/ (LeadDetailSerializer). */
export interface LeadDetail {
  id: string
  number: number
  board: ApiKeyedRef
  stage: ApiKeyedRef
  stage_entered_at: string
  temperature: ApiTemperature
  channel: ApiRef | null
  vendor: ApiRef | null
  source: ApiRef | null
  /** Money fields (constants.MONEY_FIELDS): decimal strings such as "185000.00", or null. */
  asking_price: string | null
  last_offer: string | null
  arv: string | null
  cash_mao: string | null
  rehab_estimate: string | null
  novation_mao: string | null
  list_price: string | null
  contacts: LeadContactLink[]
  properties: LeadPropertyLink[]
  seats: ApiSeat[]
  tags: ApiTagRef[]
  /**
   * D2.2c-3 H1: the lead's open Deal, or null (no deal, or only cancelled / closed ones). Absent from
   * a backend older than H1 (treated as null).
   */
  current_deal?: CurrentDeal | null
  created_by_id: string | null
  version: number
  archived_at: string | null
  created_at: string
  updated_at: string
}
