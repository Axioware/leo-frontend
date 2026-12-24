/**
 * Account and workspace reads used at sign-in, plus the rule for which workspace opens.
 * Relative imports only: this module is also loaded by the Node test runner.
 */
import { ApiError } from './errors.ts'
import { apiPathFromUrl } from './url.ts'
import type { CompanyContext, Me, Paginated, Workspace } from '../../types/api/auth.ts'

export type Requester = <T>(path: string) => Promise<T>

export const WORKSPACES_PATH = '/auth/me/workspaces/'

/** Raised when the workspace list cannot be read completely. A partial list is never used. */
export const WORKSPACE_LIST_INCOMPLETE = 'workspace_list_incomplete'

const incomplete = (why: string) =>
  new ApiError(`Your workspaces could not be loaded completely (${why}). Try again.`, 0, { code: WORKSPACE_LIST_INCOMPLETE })

export function fetchMe(request: Requester): Promise<Me> {
  return request<Me>('/auth/me/')
}

/**
 * Every workspace from GET /auth/me/workspaces/, following the server's `next` links until `next`
 * is null (a plain list answer is accepted as the whole list). Nothing is assumed about the link's
 * format; each one must point at the configured backend's API (see apiPathFromUrl) and must not
 * repeat a page already read. Any failure, including a failed page, rejects: the caller never gets
 * a partial list.
 */
export async function fetchAllWorkspaces(request: Requester, baseUrl: string): Promise<Workspace[]> {
  const all: Workspace[] = []
  const seen = new Set<string>()
  let path: string | null = WORKSPACES_PATH
  while (path !== null) {
    seen.add(path)
    const data: Paginated<Workspace> | Workspace[] = await request<Paginated<Workspace> | Workspace[]>(path)
    if (Array.isArray(data)) {
      if (seen.size > 1) throw incomplete('the server changed its answer format between pages')
      return data
    }
    if (!data || !Array.isArray(data.results)) throw incomplete('the server sent an unexpected answer')
    all.push(...data.results)
    if (data.next === null || data.next === undefined || data.next === '') return all
    if (typeof data.next !== 'string') throw incomplete('the server sent an unexpected next link')
    const nextPath = apiPathFromUrl(baseUrl, data.next)
    if (nextPath === null) throw incomplete('the next page is not on this server')
    if (seen.has(nextPath)) throw incomplete('the server repeated a page')
    path = nextPath
  }
  return all
}

export function fetchCompanyContext(request: Requester, companyId: string): Promise<CompanyContext> {
  return request<CompanyContext>(`/companies/${encodeURIComponent(companyId)}/me/`)
}

/** Openable unless suspended: the backend refuses only suspended companies ('trial' and 'active' open). */
export const isSuspended = (w: Workspace) => w.status === 'suspended'
export const isOpenable = (w: Workspace) => !isSuspended(w)

export type WorkspaceChoice =
  | { kind: 'open'; id: string; restored: boolean }
  | { kind: 'choose'; message: string | null; clearSaved: boolean }
  | { kind: 'none' }

export const SAVED_WORKSPACE_GONE = 'The workspace you were using is no longer available to you. Choose another one.'

/**
 * Which workspace opens after sign-in or a reload:
 *   - the saved one, only if it is still in the list and active;
 *   - a saved one that is gone: back to the list, with a message, and the saved id is cleared;
 *   - nothing saved: the only active workspace opens by itself; otherwise the user chooses;
 *   - no workspace at all: 'none'.
 */
export function chooseWorkspace(list: Workspace[], savedId: string | null): WorkspaceChoice {
  if (savedId) {
    const saved = list.find((w) => w.id === savedId)
    if (saved && isOpenable(saved)) return { kind: 'open', id: saved.id, restored: true }
    return { kind: 'choose', message: SAVED_WORKSPACE_GONE, clearSaved: true }
  }
  if (list.length === 0) return { kind: 'none' }
  const openable = list.filter(isOpenable)
  if (openable.length === 1 && list.length === 1) return { kind: 'open', id: openable[0].id, restored: false }
  return { kind: 'choose', message: null, clearSaved: false }
}
