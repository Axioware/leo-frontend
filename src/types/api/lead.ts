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
   * row and the stage_changed event. Not sent by the board's drag-and-drop (D2.2).
   */
  reason?: string
}

/** A refused move's gate (409 move_form_unavailable / pre_operation_hold_off): what the form would need. */
export interface MoveGate {
  key: string
  requires: string[]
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
  created_by_id: string | null
  version: number
  archived_at: string | null
  created_at: string
  updated_at: string
}
