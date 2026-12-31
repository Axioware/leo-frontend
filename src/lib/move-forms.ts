/**
 * D2.2c: the gated-move forms as pure state and decisions, tested in Node. Everything is driven by
 * the backend's definitions (GET move-forms/, apps/leads/move_forms.py): fields, requiredness and
 * options come from there; nothing here lists a reason, a category or a gate's fields.
 *
 * Rules (backend apps/leads/move_gates.py validates the same, and remains the authority):
 *   - requiredness "yes" is enforced; "no" and "unknown" are not (unknown is never guessed);
 *     "conditional" is required when the option chosen in `required_when.field` has
 *     `required_when.option_flag` true, otherwise `otherwise_required` decides;
 *   - a field with `depends_on` offers only the options whose `parent_id` is the option chosen in
 *     that field, and none until one is chosen; with no option to offer it is not shown and is sent
 *     as null (Cancelled: Title Issues has no reasons);
 *   - changing a field clears the fields that depend on it, and the fields conditional on what was
 *     cleared (Cancelled: a category change clears reason and note [LEO]); changing the reason keeps
 *     the note;
 *   - notes are trimmed; an empty optional note is omitted. The 10,000-character cap is the backend's
 *     (move_gates.NOTE_MAX; it is not published by GET move-forms/).
 *
 * D2.2c-3, the Under Contract hand-off (backend move_forms.py / move_gates.py), on the same rules:
 *   - field types `decimal` (sent as a decimal string, 0 or more, at most 2 decimals; "$" and
 *     thousands commas typed are dropped), `date` ("YYYY-MM-DD") and `member` (a membership id from
 *     the field's options: the members the server would accept for the seat; nobody else is offered);
 *   - `applies_when` {field, option_flag}: the field belongs to the form only while the option chosen
 *     in `field` has `option_flag` (the deal type's `contract_fields` / `listing_fields`). A field that
 *     does not apply is not shown, not required and NEVER sent (the server refuses it: not_allowed);
 *     its typed value is kept, so switching the deal type back restores it;
 *   - `default` (H5): a member field opens with the company's default member, only when that member
 *     is one of the field's options; anything else opens empty. It is a preselection only;
 *   - which moves are hand-offs is the server's rule (gates.gate_into), mirrored by `handoffGateOf`.
 *
 * Messages are neutral clone wording: LEO's validation wording and placement are unknown [UNK].
 *
 * Relative imports only: this module is also loaded by the Node test runner.
 */
import type { MoveFormSubmission } from '../types/api/lead.ts'
import type { MoveForm, MoveFormField, MoveFormOption, MoveFormRequiredness, MoveFormsResponse, MoveGateDefinition } from '../types/api/moveForms.ts'

/** The backend's note cap (apps/leads/move_gates.py NOTE_MAX). */
export const NOTE_MAX = 10_000

/**
 * The gates this frontend has a dialog for, with their titles [LEO]: Cancelled is "Move to
 * Cancelled"; Cold and Dead follow the destination stage ("Move to Unresponsive", "Move to Nurture",
 * "Move to Dead", "Move to Sold", "Move to Not Selling"), written null here (see dialogTitle). Cold
 * and Dead are reached from the Lead Detail stage picker (D1a-2); a board drag never enters them.
 */
export const DIALOG_GATES: Readonly<Record<string, string | null>> = {
  cancelled: 'Move to Cancelled', cold: null, dead: null,
  // D2.2c-3 [LEO]: the hand-off dialog is "Move to Under Contract", whatever Under Contract stage it lands on.
  under_contract: 'Move to Under Contract',
}

// --- which moves are hand-offs -------------------------------------------------------------------

/** The hand-off gate's key (backend gates.UNDER_CONTRACT). */
export const HANDOFF_GATE = 'under_contract'
/** The Operations board a hand-off enters (backend gates.BOARD_GATES / board.HANDOFF_SOURCE): matched by its stable key. */
export const HANDOFF_BOARD_KEY = 'under_contract'
/** The board kinds a hand-off may come from (backend gates.HANDOFF_ORIGIN_KINDS): Sales only. */
export const HANDOFF_ORIGIN_KINDS: ReadonlySet<string> = new Set(['sales'])

/**
 * The hand-off gate's key when moving a lead from board `from` into board `to`, else null. Mirrors
 * the backend's rule (gates.gate_into, [OWNER]): a move ENTERS the Under Contract board (another
 * board, matched by the board's stable key, whatever stage of it) FROM a Sales board. A move between
 * Operations boards into Under Contract, or between stages of the Under Contract board, is ordinary.
 * Never decided by a stage key. The server remains the authority: a move it gates differently is
 * answered with move_form_required or gate_mismatch.
 */
export function handoffGateOf(
  from: { boardId: string; boardKind: string | null | undefined },
  to: { boardId: string; boardKey: string | null | undefined },
): string | null {
  if (!from.boardId || !to.boardId || from.boardId === to.boardId) return null
  if (to.boardKey !== HANDOFF_BOARD_KEY) return null
  return typeof from.boardKind === 'string' && HANDOFF_ORIGIN_KINDS.has(from.boardKind) ? HANDOFF_GATE : null
}

/** A stage a hand-off can land on. */
export interface HandoffEntry { boardId: string; stageId: string; key: string; name: string }

/**
 * Where a hand-off from the Sales board's hand-off column lands: the source board's first stage, in
 * the backend's order (board.board_context: position, then name; the board-list API lists every
 * stage). Null when the board list does not have that board or it has no stage.
 */
export function handoffEntryOf(
  boards: readonly { id: string; stages?: readonly { id: string; key: string; name: string; position: number }[] }[] | null | undefined,
  sourceBoardId: string | null | undefined,
): HandoffEntry | null {
  const board = Array.isArray(boards) && sourceBoardId ? boards.find((b) => b && b.id === sourceBoardId) : undefined
  const stages = Array.isArray(board?.stages) ? [...board.stages] : []
  stages.sort((a, b) => a.position - b.position || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  const first = stages[0]
  return board && first ? { boardId: board.id, stageId: first.id, key: first.key, name: first.name } : null
}

/** The dialog's title for a move through `gateKey` into the stage named `targetName`. */
export const dialogTitle = (gateKey: string, targetName: string): string =>
  (Object.hasOwn(DIALOG_GATES, gateKey) ? DIALOG_GATES[gateKey] : null) ?? `Move to ${targetName}`

/**
 * The values a dialog opens with [LEO]: a Dead move into Sold opens with the Sold reason chosen,
 * into Not Selling with Not Selling; into Dead (or any stage without a reason of its key) with
 * nothing chosen. Matched by stable keys (the stage key and the reason key), never by label. Cold
 * and Cancelled open empty.
 */
export function presetValues(gateKey: string, form: MoveForm, targetStageKey: string | null | undefined): FormValues {
  const values = withDefaults(form, emptyValues(form))
  if (gateKey !== 'dead' || !targetStageKey) return values
  const reason = fieldOf(form, 'reason')
  const match = reason?.type === 'choice' && !reason.depends_on ? reason.options?.find((o) => o.key === targetStageKey) : undefined
  return match ? { ...values, reason: match.id } : values
}

/**
 * The values with each member field's `default` (H5) chosen, when it is one of that field's options
 * (still eligible). A default that is not offered, or not a string, is ignored: nothing is invented.
 */
export function withDefaults(form: MoveForm, values: FormValues): FormValues {
  const next: Record<string, string> = { ...values }
  for (const field of form.fields) {
    const d = field.default
    if (field.type === 'member' && typeof d === 'string' && d && (field.options ?? []).some((o) => o.id === d)) next[field.name] = d
  }
  return next
}

/** A form's values by field name: an option id, a membership id, the typed text, amount or date; '' means nothing chosen or typed. */
export type FormValues = Readonly<Record<string, string>>

/** A field's problem: one of the backend's field codes (move_gates), or a local `required` / `too_long`. */
export type FieldErrors = Readonly<Record<string, string>>

// --- definitions --------------------------------------------------------------------------------

/** The gate's definition, or null when the backend does not list it. */
export const gateDefinition = (defs: MoveFormsResponse | null | undefined, gateKey: string): MoveGateDefinition | null =>
  (Array.isArray(defs?.gates) ? defs.gates.find((g) => g && g.key === gateKey) : undefined) ?? null

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const isOption = (o: unknown) => isRecord(o) && typeof o.id === 'string' && typeof o.label === 'string'
const FIELD_TYPES: ReadonlySet<unknown> = new Set(['choice', 'text', 'decimal', 'date', 'member'])
const isCondition = (c: unknown) => c === null || c === undefined || (isRecord(c) && typeof c.field === 'string' && typeof c.option_flag === 'string')
const isField = (f: unknown) =>
  isRecord(f) && typeof f.name === 'string' && f.name !== '' && FIELD_TYPES.has(f.type)
  && (f.options === null || f.options === undefined || (Array.isArray(f.options) && f.options.every(isOption)))
  && isCondition(f.applies_when)

/** A field whose value is picked from its options (a choice, or a member). */
export const isPick = (field: Pick<MoveFormField, 'type'>) => field.type === 'choice' || field.type === 'member'

/**
 * Whether a published form has the shape this dialog reads: a `fields` array of named fields of a
 * known type whose options (if any) have an id and a label. Only what rendering needs is checked; a
 * malformed definition is treated as unavailable rather than drawn (or thrown on).
 */
export const isUsableForm = (form: unknown): form is MoveForm => isRecord(form) && Array.isArray(form.fields) && form.fields.every(isField)

/** The form of a gate the move endpoint accepts, or null (not listed, not supported, no form published, or malformed). */
export function formFor(defs: MoveFormsResponse | null | undefined, gateKey: string): MoveForm | null {
  const gate = gateDefinition(defs, gateKey)
  return gate && gate.supported === true && isUsableForm(gate.form) ? gate.form : null
}

/** Whether a drop on a column with this hint opens a gated-move dialog. */
export const opensDialog = (hint: { key: string; supported: boolean } | null | undefined): boolean =>
  !!hint && hint.supported && Object.hasOwn(DIALOG_GATES, hint.key)

export const fieldOf = (form: MoveForm, name: string): MoveFormField | undefined => form.fields.find((f) => f.name === name)

/** The option chosen in a choice (or member) field, or null. */
export function chosenOption(form: MoveForm, values: FormValues, name: string): MoveFormOption | null {
  const field = fieldOf(form, name)
  const id = values[name] ?? ''
  if (!field || !isPick(field) || !id) return null
  return field.options?.find((o) => o.id === id) ?? null
}

/** The options a choice field offers now: all of them, or for a dependent field those of the chosen parent (none until one is chosen). */
export function optionsFor(_form: MoveForm, field: MoveFormField, values: FormValues): MoveFormOption[] {
  const options = field.options ?? []
  if (!field.depends_on) return options
  const parent = values[field.depends_on] ?? ''
  return parent ? options.filter((o) => o.parent_id === parent) : []
}

/** Whether the option chosen in `when.field` has `when.option_flag` true. */
function flagHolds(form: MoveForm, values: FormValues, when: { field: string; option_flag: string }): boolean {
  const option = chosenOption(form, values, when.field) as unknown as Record<string, unknown> | null
  return !!option && option[when.option_flag] === true
}

/**
 * Whether the field belongs to the form now (D2.2c-3 `applies_when`): always without a condition;
 * otherwise only while the chosen option of the condition's field has its flag (nothing chosen: no).
 */
export const appliesNow = (form: MoveForm, field: MoveFormField, values: FormValues): boolean =>
  !field.applies_when || flagHolds(form, values, field.applies_when)

/**
 * Whether the field is shown: only while it applies; then text, amounts and dates always, a choice
 * or member field when it has options to offer.
 */
export const isShown = (form: MoveForm, field: MoveFormField, values: FormValues): boolean =>
  appliesNow(form, field, values) && (!isPick(field) || optionsFor(form, field, values).length > 0)

const enforced = (r: MoveFormRequiredness | null | undefined) => r === 'yes'

/** Whether the field must be filled now. "unknown" is never enforced; a field that does not apply is never required. */
export function isRequired(form: MoveForm, field: MoveFormField, values: FormValues): boolean {
  if (!appliesNow(form, field, values)) return false
  if (field.required !== 'conditional') return enforced(field.required)
  if (field.required_when && flagHolds(form, values, field.required_when)) return true
  return enforced(field.otherwise_required)
}

const filled = (field: MoveFormField, value: string | undefined) => (isPick(field) ? (value ?? '') !== '' : (value ?? '').trim() !== '')

/** The backend's amount rule (move_gates._MONEY: max_digits 14, 2 decimal places, 0 or more): at most 12 digits before the point. */
const AMOUNT = /^\d{1,12}(?:\.\d{1,2})?$/

/**
 * A typed amount as the decimal string to send, or null when it is not one the backend accepts:
 * spaces, a leading "$" and thousands commas are dropped; "185,000" -> "185000", "1500.5" -> "1500.5".
 * Negative amounts, more than 2 decimals or more than 12 whole digits are refused.
 */
export function normalizeAmount(text: string): string | null {
  const t = text.trim().replace(/^\$\s*/, '').replace(/,/g, '').replace(/\s+/g, '')
  if (/^\.\d/.test(t)) return normalizeAmount(`0${t}`)
  return AMOUNT.test(t) ? t : null
}

/** Whether a typed date is a real calendar date in "YYYY-MM-DD" (what a date input gives and the backend reads). */
export function isIsoDate(text: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim())
  if (!m) return false
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const date = new Date(Date.UTC(y, mo - 1, d))
  return y >= 1 && date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d
}

/**
 * The fields that must be filled now but offer nothing to choose: a required choice with no options
 * (every cancellation category disabled, say), or a dependent choice the chosen parent makes required
 * while none of its options belong to that parent. A dependent field whose parent is not chosen yet
 * is not blocked: it simply waits. While any field is blocked the move cannot be completed.
 */
export function blockedFields(form: MoveForm, values: FormValues): MoveFormField[] {
  return form.fields.filter((f) => isPick(f)
    && (!f.depends_on || (values[f.depends_on] ?? '') !== '')
    && isRequired(form, f, values)
    && optionsFor(form, f, values).length === 0)
}

/** The form-level explanation for blocked fields [PROP]: neutral words, LEO's are unknown. */
export function blockedMessage(fields: readonly Pick<MoveFormField, 'name'>[]): string {
  const words = fields.map((f) => fieldWord(f.name))
  const list = words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : words[0] ?? 'required'
  return `No ${list} choices are available right now, so this move can't be completed.`
}

/** The local problems of the current values (nothing is sent while there are any). */
export function localErrors(form: MoveForm, values: FormValues): FieldErrors {
  const errors: Record<string, string> = {}
  for (const field of form.fields) {
    if (!appliesNow(form, field, values)) continue // never sent, so never checked
    const value = values[field.name] ?? ''
    if (field.type === 'text' && value.trim().length > NOTE_MAX) errors[field.name] = 'too_long'
    else if (isRequired(form, field, values) && !filled(field, value)) errors[field.name] = 'required'
    else if (field.type === 'decimal' && value.trim() && normalizeAmount(value) === null) errors[field.name] = 'invalid'
    else if (field.type === 'date' && value.trim() && !isIsoDate(value)) errors[field.name] = 'invalid'
  }
  return errors
}

/** The empty values of a form. */
export const emptyValues = (form: MoveForm): FormValues => Object.fromEntries(form.fields.map((f) => [f.name, '']))

/**
 * `name` set to `value`. The fields that depend on it (transitively) are cleared, then the fields
 * conditional on a cleared field: a category change clears reason and note; a reason change keeps the note.
 */
export function changeValue(form: MoveForm, values: FormValues, name: string, value: string): FormValues {
  const next: Record<string, string> = { ...values, [name]: value }
  if ((values[name] ?? '') === value) return next
  const cleared = new Set<string>()
  let grew = true
  while (grew) {
    grew = false
    for (const f of form.fields) {
      if (cleared.has(f.name) || f.name === name) continue
      const dependsOnChanged = f.depends_on !== null && (f.depends_on === name || cleared.has(f.depends_on))
      const conditionalOnCleared = f.required_when !== null && cleared.has(f.required_when.field)
      if (dependsOnChanged || conditionalOnCleared) { cleared.add(f.name); grew = true }
    }
  }
  for (const f of cleared) next[f] = ''
  return next
}

/**
 * The `form` to send for `gateKey`: every field of the definition that applies now; a chosen option's
 * (or member's) id; a dependent choice with nothing chosen as null (Title Issues: no reason); a
 * trimmed note, amount (as a decimal string) or date, omitted when empty. A field that does not
 * apply (the other deal-type variant) is never sent, whatever was typed in it.
 */
export function buildForm(gateKey: string, form: MoveForm, values: FormValues): MoveFormSubmission {
  const out: Record<string, string | null> = { gate: gateKey }
  for (const field of form.fields) {
    if (!appliesNow(form, field, values)) continue
    const value = values[field.name] ?? ''
    if (field.type === 'text' || field.type === 'date') {
      const text = value.trim()
      if (text) out[field.name] = text
    } else if (field.type === 'decimal') {
      const amount = value.trim() ? normalizeAmount(value) : null
      if (amount !== null) out[field.name] = amount
    } else if (value) {
      out[field.name] = value
    } else if (field.depends_on) {
      out[field.name] = null
    }
  }
  return out as unknown as MoveFormSubmission
}

/**
 * The values with every choice no longer offered cleared (with its dependents), in field order: after
 * the definitions are read again, an option that was disabled or removed meanwhile is never sent.
 */
export function sanitizeValues(form: MoveForm, values: FormValues): FormValues {
  let next = values
  for (const field of form.fields) {
    if (!isPick(field)) continue
    const id = next[field.name] ?? ''
    if (id && !optionsFor(form, field, next).some((o) => o.id === id)) next = changeValue(form, next, field.name, '')
  }
  return next
}

// --- server answers -----------------------------------------------------------------------------

/** The backend's `fields` of a 400 move_form_invalid ({name: [{code}]}), as one code per field. */
export function fieldErrorsOf(fields: Readonly<Record<string, unknown>> | null | undefined): FieldErrors {
  const out: Record<string, string> = {}
  if (!fields || typeof fields !== 'object') return out
  for (const [name, list] of Object.entries(fields)) {
    const first = Array.isArray(list) ? list[0] : list
    const code = first && typeof first === 'object' ? (first as { code?: unknown }).code : first
    if (typeof code === 'string' && code) out[name] = code
  }
  return out
}

/**
 * Field codes after which the options are read again and the refused choice is cleared: the option
 * changed on the server, or (D2.2c-3 hand-off, on dispo / tc) the chosen member can no longer hold
 * the seat (removed or inactive, Read Only, or without the seat's job role).
 */
export const OPTION_CODES: ReadonlySet<string> = new Set([
  'option_not_found', 'option_disabled', 'option_wrong_category',
  'seat_holder_not_found', 'seat_holder_read_only', 'seat_holder_ineligible',
])

/** Whether these field errors mean the options should be read again. */
export const needsOptionReload = (errors: FieldErrors) => Object.values(errors).some((c) => OPTION_CODES.has(c))

/** The values with every field whose chosen option the server refused cleared (with its dependents). */
export function withoutRefusedOptions(form: MoveForm, values: FormValues, errors: FieldErrors): FormValues {
  let next = values
  for (const [name, code] of Object.entries(errors)) if (OPTION_CODES.has(code) && fieldOf(form, name)) next = changeValue(form, next, name, '')
  return next
}

/** Field names whose words are not the name itself: the seats are "Dispo" and "TC" (backend seat roles operations / tc) [LEO]. */
const FIELD_WORDS: Readonly<Record<string, string>> = { tc: 'TC', dispo: 'Dispo' }

/**
 * The field's label in neutral words: the field name ("category", "reason", "note", "deal type",
 * "listed at", "listing agreement sent on" [LEO]), except the seats ("Dispo", "TC").
 */
export const fieldWord = (name: string) => (Object.hasOwn(FIELD_WORDS, name) ? FIELD_WORDS[name] : name.replace(/_/g, ' '))

/** The field's label as a heading: its words with a capital first letter ("Deal type", "Listed at", "TC"). */
export const fieldLabel = (name: string) => fieldWord(name).replace(/^./, (c) => c.toUpperCase())

/** A field error as a neutral message [PROP]: LEO's wording is unknown. */
export function fieldMessage(field: Pick<MoveFormField, 'name' | 'type'>, code: string): string {
  const word = fieldWord(field.name)
  const label = fieldLabel(field.name)
  switch (code) {
    case 'required':
      if (field.type === 'text') return `Enter a ${word}.`
      if (field.type === 'choice') return `Choose a ${word}.`
      if (field.type === 'member') return `Choose the ${word}.`
      return `${label} is required.`
    case 'seat_holder_not_found':
      return 'That member is no longer an active member of this workspace. Choose another.'
    case 'seat_holder_read_only':
      return `That member is Read Only and can't be the ${word}. Choose another.`
    case 'seat_holder_ineligible':
      return `That member no longer has the job role to be the ${word}. Choose another.`
    case 'seat_already_held':
      return `This lead already has a different ${word}. Choose its current ${word}, or cancel.`
    case 'not_allowed':
      return `No ${word} applies here. Clear it and try again.`
    case 'too_long':
      return `The ${word} is too long (${NOTE_MAX.toLocaleString('en-US')} characters at most).`
    case 'option_not_found':
    case 'option_disabled':
    case 'option_wrong_category':
      return `That ${word} is no longer available. Choose another.`
    case 'invalid':
      if (field.type === 'decimal') return 'Enter an amount of 0 or more, with at most 2 decimal places.'
      if (field.type === 'date') return 'Enter a valid date.'
      return `Choose a valid ${word}.`
    default:
      return `Check the ${word}.`
  }
}

/** A new request id (UUID v4) for one submission. crypto.randomUUID needs a secure context, so getRandomValues is the fallback. */
export function newRequestId(): string {
  const c = globalThis.crypto
  if (typeof c?.randomUUID === 'function') return c.randomUUID()
  const b = new Uint8Array(16)
  c.getRandomValues(b)
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

// --- dialog ownership (the board page's single gated-move dialog) --------------------------------

/** What identifies the dialog a submission belongs to: the request id it was sent with. */
export interface DialogOwner { readonly requestId: string }

/** Whether `current` is still the dialog the submission with `requestId` came from. */
export const ownsDialog = (current: DialogOwner | null, requestId: string): boolean => current !== null && current.requestId === requestId

/**
 * The dialog after the submission with `requestId` finished: unchanged when it is no longer that
 * submission's dialog (a late answer never closes or rewrites a newer one); otherwise closed when
 * done, or given a fresh request id when the form was refused (nothing was stored).
 */
export function afterSubmission<T extends DialogOwner>(current: T | null, requestId: string, result: 'done' | 'refused', freshId: () => string): T | null {
  if (!current || !ownsDialog(current, requestId)) return current
  return result === 'done' ? null : { ...current, requestId: freshId() }
}

/** A move_form_required fallback opens its dialog only when no other dialog is open. */
export const fallbackMayOpen = (current: DialogOwner | null): boolean => current === null
