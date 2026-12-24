import { env } from '@/lib/env'
import { createSession, type KeyValueStore, type Method } from '@/services/api/session'

function tabStorage(): KeyValueStore | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null
  } catch {
    return null // blocked storage: the session is kept in memory only
  }
}

/** The app's one session (tokens, refresh, sign-out). See session.ts. */
export const session = createSession({
  baseUrl: env.apiBaseUrl,
  fetch: (input, init) => fetch(input, init),
  storage: tabStorage(),
  channel: () => (typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('leo-session')),
})

const call = <T>(method: Method, path: string, body?: unknown, signal?: AbortSignal) =>
  session.request<T>(path, { method, body, signal })

/**
 * Authenticated JSON requests. Paths are relative to `/api/v1` and start with `/`.
 * Not used by CRM screens yet: they still read mock data (F0a).
 */
export const apiClient = {
  get: <T>(path: string, signal?: AbortSignal) => call<T>('GET', path, undefined, signal),
  post: <T>(path: string, body?: unknown) => call<T>('POST', path, body),
  put: <T>(path: string, body?: unknown) => call<T>('PUT', path, body),
  patch: <T>(path: string, body?: unknown) => call<T>('PATCH', path, body),
  delete: <T>(path: string) => call<T>('DELETE', path),
}

/** `/companies/{id}` + path, for the company-scoped endpoints. */
export const companyPath = (companyId: string, path: string) => `/companies/${encodeURIComponent(companyId)}${path}`
