/**
 * D2.3b-2: the current Deal's expenses on the API Lead Detail page: the categories, amount entry, the
 * Closing costs / Commission percentage helpers, display of the backend's total and Profit, request
 * bodies and how a failed write is reported.
 *
 *   - The backend computes the total and Profit (revenue minus expenses; null without revenue). They
 *     are shown exactly as sent, never calculated or sent from here.
 *   - The percentage helpers only fill the Amount field; the percentage itself is never sent.
 *   - Money is handled as decimal strings and integer cents (BigInt): no floating point.
 *
 * Relative imports only: this module is also loaded by the Node test runner.
 */
import { formatDecimalUsd } from './board-view.ts'
import { toApiError, type ApiError } from '../services/api/errors.ts'
import type { CurrentDeal, DealExpense, ExpenseCategory, ExpenseCreateRequest, ExpenseUpdateRequest } from '../types/api/lead.ts'

/** The categories in LEO's order (backend EXPENSE_CATEGORIES). */
export const EXPENSE_CATEGORIES: readonly { key: ExpenseCategory; label: string }[] = [
  { key: 'rehab', label: 'Rehab' },
  { key: 'holding', label: 'Holding' },
  { key: 'acquisition', label: 'Acquisition' },
  { key: 'marketing', label: 'Marketing' },
  { key: 'dispo', label: 'Dispo' },
  { key: 'closing_costs', label: 'Closing costs' },
  { key: 'commission', label: 'Commission' },
  { key: 'buyer_credit', label: 'Buyer credit' },
  { key: 'seller_credit', label: 'Seller credit' },
  { key: 'other', label: 'Other' },
]

/** The category a new expense starts with [LEO]. */
export const DEFAULT_EXPENSE_CATEGORY: ExpenseCategory = 'rehab'

/** The backend's note limit (EXPENSE_NOTE_MAX). */
export const EXPENSE_NOTE_MAX = 2000

/** The Closing costs suggestion: 2% of the contract price [LEO]. */
export const CLOSING_COSTS_SUGGESTED_PERCENT = '2'

/** The categories whose form offers a percentage helper. */
export const percentHelperOf = (category: ExpenseCategory): boolean => category === 'closing_costs' || category === 'commission'

export const categoryLabel = (key: string): string => EXPENSE_CATEGORIES.find((c) => c.key === key)?.label ?? key

// --- decimal strings ---------------------------------------------------------------------------

const DECIMAL = /^(\d+)(?:\.(\d+))?$/

/** A non-negative decimal string as an integer and its scale ("12.5" -> 125n, 1), or null. */
function units(value: string): { n: bigint; scale: number } | null {
  const m = DECIMAL.exec(value)
  if (!m) return null
  const frac = m[2] ?? ''
  return { n: BigInt(m[1] + frac), scale: frac.length }
}

/** Integer cents as "1234.50". */
function centsToString(cents: bigint): string {
  const negative = cents < 0n
  const abs = negative ? -cents : cents
  const whole = abs / 100n
  const frac = (abs % 100n).toString().padStart(2, '0')
  return `${negative ? '-' : ''}${whole}.${frac}`
}

/** n / 10^scale rounded half-up to cents. */
function roundToCents(n: bigint, scale: number): bigint {
  if (scale <= 2) return n * 10n ** BigInt(2 - scale)
  const divisor = 10n ** BigInt(scale - 2)
  return (n + divisor / 2n) / divisor
}

/**
 * What the user typed in Amount, as the decimal string the backend takes ("1234.50"), or an error.
 * "$" and thousands separators are allowed; at most two decimals and 12 digits before the point
 * (the backend's Decimal(14, 2)); 0 or more.
 */
export function parseAmount(input: string): { ok: true; value: string } | { ok: false; error: string } {
  const cleaned = input.trim().replace(/^\$/, '').replace(/,/g, '').trim()
  if (cleaned === '') return { ok: false, error: 'Enter an amount.' }
  if (cleaned.startsWith('-')) return { ok: false, error: 'The amount must be 0 or more.' }
  const m = /^(\d*)(?:\.(\d*))?$/.exec(cleaned)
  if (!m || (m[1] === '' && (m[2] ?? '') === '')) return { ok: false, error: 'Enter the amount as a number, like 1250 or 1250.50.' }
  const frac = m[2] ?? ''
  if (frac.length > 2) return { ok: false, error: 'Use at most two decimal places.' }
  const whole = (m[1] || '0').replace(/^0+(?=\d)/, '')
  if (whole.length > 12) return { ok: false, error: 'The amount is too large.' }
  return { ok: true, value: `${whole}.${frac.padEnd(2, '0')}` }
}

/** A percentage the user typed ("2", "2.5", "2.5%"), or null when it is not a non-negative number. */
export function parsePercent(input: string): string | null {
  const cleaned = input.trim().replace(/%$/, '').trim()
  if (!/^\d+(?:\.\d+)?$/.test(cleaned) && !/^\d*\.\d+$/.test(cleaned)) return null
  return cleaned.startsWith('.') ? `0${cleaned}` : cleaned
}

/**
 * `percent` % of `base` (a decimal string such as the Buyer price), rounded to cents, as "1234.50".
 * null when either is missing or malformed: the helper then offers nothing.
 */
export function amountFromPercent(base: string | null | undefined, percent: string | null | undefined): string | null {
  if (typeof base !== 'string' || typeof percent !== 'string') return null
  const b = units(base)
  const p = units(percent)
  if (!b || !p) return null
  return centsToString(roundToCents(b.n * p.n, b.scale + p.scale + 2))
}

/** The Closing costs suggestion: 2% of the deal's contract price, or null without a contract price. */
export const closingCostsSuggestion = (contractPrice: string | null | undefined): string | null =>
  amountFromPercent(contractPrice, CLOSING_COSTS_SUGGESTED_PERCENT)

/** A decimal string the way the Deal card shows money ("$1,250", "-$300"); "—" when null or malformed. */
export const moneyText = (value: string | null | undefined): string => (typeof value === 'string' ? formatDecimalUsd(value) : null) ?? '—'

/** The current Deal's expenses, total and Profit as the backend sent them (an older backend sends none). */
export function expenseFigures(deal: CurrentDeal): { expenses: DealExpense[]; total: string | null; profit: string | null; supported: boolean } {
  const supported = Array.isArray(deal.expenses)
  return {
    expenses: supported ? (deal.expenses as DealExpense[]) : [],
    total: typeof deal.expenses_total === 'string' ? deal.expenses_total : null,
    profit: typeof deal.profit === 'string' ? deal.profit : null,
    supported,
  }
}

// --- the form ----------------------------------------------------------------------------------

/** The Add / Edit form's values, as typed. */
export interface ExpenseDraft {
  category: ExpenseCategory
  amount: string
  note: string
}

export const emptyDraft = (): ExpenseDraft => ({ category: DEFAULT_EXPENSE_CATEGORY, amount: '', note: '' })

/** The draft an Edit starts from: the expense as the server has it (amount without trailing ".00"). */
export const draftOf = (expense: DealExpense): ExpenseDraft => ({
  category: expense.category,
  amount: expense.amount.replace(/\.00$/, ''),
  note: expense.note ?? '',
})

export type DraftCheck = { ok: true; amount: string; note: string } | { ok: false; errors: { amount?: string; note?: string } }

/** Checks a draft before it is sent (the server checks again). */
export function checkDraft(draft: ExpenseDraft): DraftCheck {
  const errors: { amount?: string; note?: string } = {}
  const amount = parseAmount(draft.amount)
  if (!amount.ok) errors.amount = amount.error
  const note = draft.note.trim()
  if (note.length > EXPENSE_NOTE_MAX) errors.note = `The note can be at most ${EXPENSE_NOTE_MAX} characters.`
  if (!amount.ok || errors.note) return { ok: false, errors }
  return { ok: true, amount: amount.value, note }
}

/** POST body: category, amount and note only (never a percentage). */
export function createBody(draft: ExpenseDraft, amount: string, note: string): ExpenseCreateRequest {
  return { category: draft.category, amount, note }
}

/** PATCH body: the expense's version plus only what changed. null when nothing changed. */
export function updateBody(expense: DealExpense, draft: ExpenseDraft, amount: string, note: string): ExpenseUpdateRequest | null {
  const body: ExpenseUpdateRequest = { expected_version: expense.version }
  if (draft.category !== expense.category) body.category = draft.category
  if (amount !== expense.amount) body.amount = amount
  if (note !== (expense.note ?? '')) body.note = note
  return Object.keys(body).length === 1 ? null : body
}

// --- failures ----------------------------------------------------------------------------------

/**
 * How a failed expense write is reported. `reload`: the lead's figures on screen are out of date (the
 * expense or the deal changed), so the page reads the lead again. `fields`: messages for the form.
 */
export interface ExpenseFailure {
  message: string
  reload: boolean
  fields?: { category?: string; amount?: string; note?: string }
}

function fieldMessage(value: unknown): string | undefined {
  if (typeof value === 'string') return value
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0]
  return undefined
}

export function classifyExpenseFailure(error: unknown): ExpenseFailure {
  const e: ApiError = toApiError(error)
  switch (e.code) {
    case 'expense_version_conflict':
      return { message: 'This expense was changed by someone else. The latest figures are shown; try again.', reload: true }
    case 'deal_not_current':
      return { message: 'This deal is no longer the lead’s current deal. The lead has been reloaded.', reload: true }
    case 'expense_not_found':
      return { message: 'This expense no longer exists. The lead has been reloaded.', reload: true }
    case 'deal_not_found':
      return { message: 'This deal no longer exists. The lead has been reloaded.', reload: true }
    case 'lead_not_found':
      return { message: 'This lead no longer exists.', reload: true }
    case 'not_authorized':
      return { message: 'You don’t have permission to change this lead’s expenses.', reload: false }
    case 'company_suspended':
      return { message: e.detail, reload: false }
    default:
      break
  }
  if (e.status === 400) {
    const f = e.fields ?? {}
    const fields = { category: fieldMessage(f.category), amount: fieldMessage(f.amount), note: fieldMessage(f.note) }
    const any = fields.category || fields.amount || fields.note
    return { message: any ? 'Check the highlighted fields.' : e.detail, reload: false, ...(any ? { fields } : {}) }
  }
  if (e.status === 403) return { message: 'You don’t have permission to change this lead’s expenses.', reload: false }
  if (e.status === 404) return { message: 'Not found. The lead has been reloaded.', reload: true }
  if (e.status === 409) return { message: e.detail, reload: true }
  return { message: e.detail, reload: false }
}
