import { create } from 'zustand'
import { env } from '@/lib/env'
import { queryClient } from '@/lib/query-client'
import { session } from '@/services/api/client'
import { ApiError, toApiError } from '@/services/api/errors'
import { chooseWorkspace, fetchAllWorkspaces, fetchCompanyContext, fetchMe, isOpenable } from '@/services/api/workspaces'
import type { CompanyContext, Me, Workspace } from '@/types/api/auth'

/**
 * Who is signed in and which workspace is open. NOT persisted: tokens live in the session module
 * (access token in memory, refresh token in sessionStorage). This store holds no token.
 *
 * status:
 *   disabled          no backend configured: the demo runs as before, nothing is checked
 *   booting           restoring a saved session
 *   unavailable       the backend could not be reached while restoring (retry offered)
 *   signedOut         show the sign-in page
 *   choosingWorkspace signed in, a workspace must be picked
 *   noWorkspace       signed in, but the account has no workspace
 *   ready             signed in with a workspace open
 */
export type AuthStatus = 'disabled' | 'booting' | 'unavailable' | 'signedOut' | 'choosingWorkspace' | 'noWorkspace' | 'ready'

interface AuthState {
  status: AuthStatus
  user: Me | null
  workspaces: Workspace[]
  context: CompanyContext | null
  /** A message for the sign-in or workspace page (session ended, workspace gone...). */
  message: string | null
  boot: () => Promise<void>
  login: (email: string, password: string) => Promise<void>
  selectWorkspace: (companyId: string) => Promise<void>
  switchWorkspace: () => void
  logout: () => Promise<void>
}

const request = <T>(path: string) => session.request<T>(path)

const SESSION_ENDED = 'Your session has ended. Sign in again.'
const COPIED_TAB = 'This tab was copied from another tab that is still signed in. Sign in to use this tab separately.'
const WORKSPACE_REFUSED = 'That workspace is not available to you right now. Choose another one.'

const signedOutState = { user: null, workspaces: [], context: null }
let bootPromise: Promise<void> | null = null

export const useAuthStore = create<AuthState>()((set, get) => {
  session.onEnded((reason) => {
    queryClient.clear()
    set({ ...signedOutState, status: 'signedOut', message: reason === 'expired' ? SESSION_ENDED : null })
  })

  /** After sign-in or a restore: the account, every workspace page, then the workspace to open. */
  async function loadAccount() {
    const [user, workspaces] = await Promise.all([fetchMe(request), fetchAllWorkspaces(request, env.apiBaseUrl)])
    set({ user, workspaces })
    const choice = chooseWorkspace(workspaces, session.getCompanyId())
    if (choice.kind === 'open') return openWorkspace(choice.id)
    if (choice.kind === 'none') return set({ status: 'noWorkspace', context: null, message: null })
    if (choice.clearSaved) session.setCompanyId(null)
    set({ status: 'choosingWorkspace', context: null, message: choice.message })
  }

  async function openWorkspace(companyId: string) {
    try {
      const context = await fetchCompanyContext(request, companyId)
      if (get().context?.company.id !== companyId) queryClient.clear() // no data from another workspace
      session.setCompanyId(companyId)
      set({ status: 'ready', context, message: null })
    } catch (error) {
      const failure = toApiError(error)
      if (failure.status === 403 || failure.status === 404) {
        session.setCompanyId(null)
        set({ status: 'choosingWorkspace', context: null, message: WORKSPACE_REFUSED })
        return
      }
      throw failure
    }
  }

  return {
    status: env.authEnabled ? 'booting' : 'disabled',
    ...signedOutState,
    message: null,

    boot() {
      if (!env.authEnabled) return Promise.resolve()
      bootPromise ??= (async () => {
        set({ status: 'booting', message: null })
        try {
          const result = await session.restore()
          if (result === 'none') return set({ status: 'signedOut' })
          if (result === 'duplicate') return set({ status: 'signedOut', message: COPIED_TAB })
          await loadAccount()
        } catch (error) {
          const failure = toApiError(error)
          if (failure.status === 401) return set({ ...signedOutState, status: 'signedOut', message: SESSION_ENDED })
          set({ status: 'unavailable', message: failure.detail })
        } finally {
          bootPromise = null
        }
      })()
      return bootPromise
    },

    async login(email, password) {
      await session.login(email, password)
      try {
        await loadAccount()
      } catch (error) {
        await session.logout() // never leave a half signed-in state behind
        throw error instanceof ApiError ? error : toApiError(error)
      }
    },

    async selectWorkspace(companyId) {
      const target = get().workspaces.find((w) => w.id === companyId)
      if (!target || !isOpenable(target)) {
        set({ message: WORKSPACE_REFUSED })
        return
      }
      await openWorkspace(companyId)
    },

    switchWorkspace() {
      if (get().status === 'ready' && get().workspaces.length > 1) set({ status: 'choosingWorkspace', message: null })
    },

    async logout() {
      await session.logout() // onEnded resets this store and the query cache
      queryClient.clear()
      set({ ...signedOutState, status: env.authEnabled ? 'signedOut' : 'disabled', message: null })
    },
  }
})
