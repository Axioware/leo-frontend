/**
 * D2.2c: the move-form definitions (backend GET /api/v1/companies/{company_id}/move-forms/) and the
 * board gate hints. Field names are exactly what the API sends. Sources in the backend:
 *   definitions   apps/leads/move_form_serializers.py  MoveFormsSerializer (built by move_forms.definitions)
 *   gate hints    apps/leads/move_form_serializers.py  GateHintSerializer (board columns: move_gate / entry_gate)
 *
 * A definition never makes a gate passable: `supported` says whether the move endpoint accepts moves
 * through it (with the form), and the move endpoint remains the authority.
 */

/** How required a field is. "conditional": see `required_when`; "unknown": unresolved, never enforced. */
export type MoveFormRequiredness = 'yes' | 'no' | 'unknown' | 'conditional'

/** One option of a choice field (MoveFormOptionSerializer). Only enabled options are listed, in order. */
export interface MoveFormOption {
  id: string
  /** Stable machine key; never changes when the label is renamed. */
  key: string
  label: string
  /** For a field with `depends_on`: the id of the option of that field this option belongs to. */
  parent_id: string | null
  /** Choosing this option makes a conditional note required. */
  requires_note: boolean
  /** Choosing this option (a cancellation category) makes the conditional reason required. */
  requires_reason: boolean
  /** D2.2c-3: deal-type options only (the Under Contract `deal_type` field): the type's configured order. */
  position?: number
  /** D2.2c-3: deal-type options only: this type uses contract_price / contract_sent_on. */
  contract_fields?: boolean
  /** D2.2c-3: deal-type options only: this type uses listed_at / listing_agreement_sent_on (Retail Listing). */
  listing_fields?: boolean
}

/** RequiredWhenSerializer: the field is required when the option chosen in `field` has `option_flag` true. */
export interface MoveFormRequiredWhen {
  field: string
  option_flag: string
}

/**
 * A field's type (MoveFormFieldSerializer.type). D2.2c-3 adds the hand-off's:
 *   decimal  a number or decimal string, 0 or more, at most 2 decimal places (sent as a string)
 *   date     "YYYY-MM-DD"
 *   member   a membership id from `options` (the members the server would accept for the seat)
 */
export type MoveFormFieldType = 'choice' | 'text' | 'decimal' | 'date' | 'member'

/** MoveFormFieldSerializer. */
export interface MoveFormField {
  name: string
  type: MoveFormFieldType
  required: MoveFormRequiredness
  /** Set when `required` is "conditional". */
  required_when: MoveFormRequiredWhen | null
  /** Requiredness when the condition does not hold. */
  otherwise_required: MoveFormRequiredness | null
  /** Options are filtered by the option chosen in this field (their `parent_id`). */
  depends_on: string | null
  /** Enabled options in order (member fields: the eligible members); null for text, decimal and date fields. */
  options: MoveFormOption[] | null
  /**
   * D2.2c-3: set when the field belongs to the form only while the option chosen in `field` has
   * `option_flag` true (Under Contract: contract_price / contract_sent_on with `contract_fields`,
   * listed_at / listing_agreement_sent_on with `listing_fields`). Sent otherwise, it is refused
   * (not_allowed). Absent from a backend older than D2.2c-3 (treated as null).
   */
  applies_when?: MoveFormRequiredWhen | null
  /**
   * D2.2c-3 H5: member fields (dispo, tc): the company's default member, only when it is one of the
   * field's options (still eligible), to preselect; null otherwise and on every other field. Absent
   * from a backend older than H5 (treated as null).
   */
  default?: string | null
}

/** MoveFormSerializer. */
export interface MoveForm {
  fields: MoveFormField[]
}

/** MoveGateDefinitionSerializer. */
export interface MoveGateDefinition {
  key: string
  /** True only when the move service accepts moves through this gate (with its form). */
  supported: boolean
  /** The 409 code moves through this gate get while it is not supported; null when supported. */
  refusal_code: string | null
  /** Null: no form definition is published for this gate. */
  form: MoveForm | null
}

/** GET move-forms/ (MoveFormsSerializer). */
export interface MoveFormsResponse {
  gates: MoveGateDefinition[]
}

/** A board column's gate hint (GateHintSerializer). Informational only: the move endpoint decides. */
export interface GateHint {
  key: string
  /** False: the move service refuses this move (409). */
  supported: boolean
}
