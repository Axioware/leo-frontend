/**
 * D2.2b: the lead endpoints the board's stage moves need (backend L1b-1).
 *
 *   POST /companies/{cid}/leads/{lead_id}/move/   moveLead   (leads.edit)
 *   GET  /companies/{cid}/leads/{lead_id}/        fetchLead  (leads.view)
 *
 * Like boards.ts, every function takes the request function to use as its first argument: the app
 * passes `apiClient.post` / `apiClient.get` (services/api/client.ts), so requests go through the
 * one session (token, shared refresh, the single retry after a 401). Nothing here authenticates,
 * refreshes or retries on its own: a move POST is never sent twice by this module.
 *
 * Relative imports only: this module is also loaded by the Node test runner.
 */
import type { BoardGetter } from './boards.ts'
import type { LeadDetail, MoveLeadRequest } from '../../types/api/lead.ts'

/** The shape of apiClient.post. */
export type LeadPoster = <T>(path: string, body?: unknown) => Promise<T>

const segment = (value: string) => encodeURIComponent(value)

export const leadPath = (companyId: string, leadId: string) => `/companies/${segment(companyId)}/leads/${segment(leadId)}/`
export const leadMovePath = (companyId: string, leadId: string) => `${leadPath(companyId, leadId)}move/`

/**
 * Moves the lead to `request.stage` on `request.board`. Resolves with the lead detail (its new
 * stage, `stage_entered_at` and `version`); a move to the current stage is a no-op that answers 200
 * with the version unchanged. Rejects with the backend's ApiError otherwise.
 *
 * Only the move fields are sent (the backend refuses unknown fields); `reason`, `form` (D2.2c) and
 * `request_id` (D2.2c) only when given.
 */
export function moveLead(post: LeadPoster, companyId: string, leadId: string, request: MoveLeadRequest): Promise<LeadDetail> {
  const body: MoveLeadRequest = { expected_version: request.expected_version, board: request.board, stage: request.stage }
  if (request.reason !== undefined) body.reason = request.reason
  if (request.form !== undefined) body.form = request.form
  if (request.request_id !== undefined) body.request_id = request.request_id
  return post<LeadDetail>(leadMovePath(companyId, leadId), body)
}

/** One lead, as the member may see it (an out-of-scope, deleted or other company's lead is 404 lead_not_found). */
export function fetchLead(get: BoardGetter, companyId: string, leadId: string, signal?: AbortSignal): Promise<LeadDetail> {
  return get<LeadDetail>(leadPath(companyId, leadId), signal)
}
