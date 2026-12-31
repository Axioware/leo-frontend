/**
 * D2.2c: the move-form definitions (backend D2.2c-1, permission leads.view).
 *
 *   GET /companies/{cid}/move-forms/   fetchMoveForms
 *
 * Like boards.ts, the GET function is passed in (the app passes `apiClient.get`), so the request goes
 * through the one session. A definition is informational: the move endpoint remains the authority.
 *
 * Relative imports only: this module is also loaded by the Node test runner.
 */
import type { BoardGetter } from './boards.ts'
import type { MoveFormsResponse } from '../../types/api/moveForms.ts'

export const moveFormsPath = (companyId: string) => `/companies/${encodeURIComponent(companyId)}/move-forms/`

/** Every move gate: whether the move endpoint accepts it, its refusal code, and its form (enabled options, in order). */
export function fetchMoveForms(get: BoardGetter, companyId: string, signal?: AbortSignal): Promise<MoveFormsResponse> {
  return get<MoveFormsResponse>(moveFormsPath(companyId), signal)
}
