/**
 * D2.3b-2: a Deal's expenses (backend apps/leads/views.py LeadDealExpensesView / LeadDealExpenseView).
 *
 *   GET    /companies/{cid}/leads/{lead_id}/deals/{deal_id}/expenses/                 leads.view
 *   POST   /companies/{cid}/leads/{lead_id}/deals/{deal_id}/expenses/                 leads.edit
 *   PATCH  /companies/{cid}/leads/{lead_id}/deals/{deal_id}/expenses/{expense_id}/    leads.edit
 *   DELETE /companies/{cid}/leads/{lead_id}/deals/{deal_id}/expenses/{expense_id}/?expected_version=N
 *
 * The writes answer the full lead detail (its current Deal's expenses, total and Profit), so the page
 * uses that answer instead of reading the lead again. Like leads.ts, each function takes the request
 * function to use (apiClient.post / patch / delete / get): every request goes through the one session.
 * Nothing here retries; a write is sent once.
 *
 * Relative imports only: this module is also loaded by the Node test runner.
 */
import type { BoardGetter } from './boards.ts'
import { leadPath, type LeadPoster } from './leads.ts'
import type { DealExpenseList, ExpenseCreateRequest, ExpenseUpdateRequest, LeadDetail } from '../../types/api/lead.ts'

/** The shape of apiClient.delete. */
export type LeadDeleter = <T>(path: string) => Promise<T>

const segment = (value: string) => encodeURIComponent(value)

export const expensesPath = (companyId: string, leadId: string, dealId: string) =>
  `${leadPath(companyId, leadId)}deals/${segment(dealId)}/expenses/`
export const expensePath = (companyId: string, leadId: string, dealId: string, expenseId: string) =>
  `${expensesPath(companyId, leadId, dealId)}${segment(expenseId)}/`

/** A Deal's expenses, total and Profit (any of the lead's Deals). Lead Detail already carries the current Deal's. */
export function fetchExpenses(get: BoardGetter, companyId: string, leadId: string, dealId: string, signal?: AbortSignal): Promise<DealExpenseList> {
  return get<DealExpenseList>(expensesPath(companyId, leadId, dealId), signal)
}

/** Adds an expense to the lead's current Deal. Only category, amount and note are sent. */
export function addExpense(post: LeadPoster, companyId: string, leadId: string, dealId: string, request: ExpenseCreateRequest): Promise<LeadDetail> {
  const body: ExpenseCreateRequest = { category: request.category, amount: request.amount }
  if (request.note !== undefined) body.note = request.note
  return post<LeadDetail>(expensesPath(companyId, leadId, dealId), body)
}

/** Changes an expense; `expected_version` is the expense's. Only the given fields are sent. */
export function updateExpense(
  patch: LeadPoster, companyId: string, leadId: string, dealId: string, expenseId: string, request: ExpenseUpdateRequest,
): Promise<LeadDetail> {
  const body: ExpenseUpdateRequest = { expected_version: request.expected_version }
  if (request.category !== undefined) body.category = request.category
  if (request.amount !== undefined) body.amount = request.amount
  if (request.note !== undefined) body.note = request.note
  return patch<LeadDetail>(expensePath(companyId, leadId, dealId, expenseId), body)
}

/** Deletes an expense (?expected_version=N, the expense's version). */
export function deleteExpense(
  del: LeadDeleter, companyId: string, leadId: string, dealId: string, expenseId: string, expectedVersion: number,
): Promise<LeadDetail> {
  return del<LeadDetail>(`${expensePath(companyId, leadId, dealId, expenseId)}?expected_version=${encodeURIComponent(String(expectedVersion))}`)
}
