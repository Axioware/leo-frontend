/**
 * The signed-in session: tokens, authenticated requests, refresh, restore and sign-out.
 *
 * Storage (decision D1):
 *   - the ACCESS token lives only in this module's memory, never in Zustand, localStorage or a URL;
 *   - the REFRESH token, the selected company id and a session id live in sessionStorage under one
 *     key, so a reload of the same tab can restore the session.
 *
 * Refresh (the backend rotates refresh tokens and refuses a spent one):
 *   - one shared refresh promise: however many requests fail with 401 at once, one refresh runs;
 *   - each request remembers the access token it was sent with. A 401 for a token that has already
 *     been replaced is retried with the current token, without refreshing again;
 *   - every request is retried at most once;
 *   - the rotated refresh token is saved as soon as the refresh succeeds, before any retry is sent.
 *
 * Sign-out waits for a refresh in flight, so it revokes the newest refresh token, then clears the
 * local session whatever the server answers. No new refresh starts while signing out.
 *
 * A copied tab (tab duplication, or a window opened from this one) can start with a copy of this
 * tab's sessionStorage. Before restoring, the session asks other tabs over a BroadcastChannel
 * whether one of them already uses the same session; if so, the copy is discarded (it would
 * otherwise spend the refresh token the original tab still needs) and the user signs in again.
 *
 * Nothing here logs. Errors carry only the server's {detail, code} (see errors.ts).
 * Relative imports only: this module is also loaded by the Node test runner.
 */
import { ApiError, errorFromResponse, toApiError } from './errors.ts'
import { apiUrl } from './url.ts'

export interface KeyValueStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface ChannelLike {
  postMessage(message: unknown): void
  addEventListener(type: 'message', listener: (event: { data: unknown }) => void): void
  removeEventListener(type: 'message', listener: (event: { data: unknown }) => void): void
  close(): void
}

export interface SessionDeps {
  baseUrl: string
  fetch: (input: string, init: RequestInit) => Promise<Response>
  /** sessionStorage, or null when unavailable (then the session is kept in memory only). */
  storage: KeyValueStore | null
  /** A BroadcastChannel factory, or null where there is none. */
  channel?: (() => ChannelLike | null) | null
  /** How long to wait for another tab to answer the duplicate check. */
  probeMs?: number
  newId?: () => string
}

export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export interface RequestOptions {
  method?: Method
  body?: unknown
  signal?: AbortSignal
  /** false for the auth endpoints themselves: no token is sent and a 401 is never retried. */
  auth?: boolean
}

export type EndReason = 'logout' | 'expired'
export type RestoreResult = 'none' | 'restored' | 'duplicate'

export const STORAGE_KEY = 'leo.session'

interface Saved {
  v: 1
  refresh: string
  companyId: string | null
  sid: string
}

interface TokenPair {
  access: string
  refresh: string
}

const sessionEnded = () => new ApiError('Your session has ended. Sign in again.', 401, { code: 'token_invalid' })

function memoryStore(): KeyValueStore {
  const map = new Map<string, string>()
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  }
}

function randomId(): string {
  const bytes = new Uint8Array(16)
  globalThis.crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function createSession(deps: SessionDeps) {
  const store = deps.storage ?? memoryStore()
  const probeMs = deps.probeMs ?? 250
  const newId = deps.newId ?? randomId

  let access: string | null = null
  let refreshPromise: Promise<string> | null = null
  let closingPromise: Promise<void> | null = null
  let claimedSid: string | null = null
  let claimChannel: ChannelLike | null = null
  const listeners = new Set<(reason: EndReason) => void>()

  // --- sessionStorage ------------------------------------------------------------------------

  function read(): Saved | null {
    let raw: string | null = null
    try {
      raw = store.getItem(STORAGE_KEY)
    } catch {
      return null
    }
    if (!raw) return null
    try {
      const data = JSON.parse(raw) as Partial<Saved>
      if (data && data.v === 1 && typeof data.refresh === 'string' && data.refresh && typeof data.sid === 'string') {
        return { v: 1, refresh: data.refresh, sid: data.sid, companyId: typeof data.companyId === 'string' ? data.companyId : null }
      }
    } catch {
      /* fall through: unreadable */
    }
    clearStorage()
    return null
  }

  function write(saved: Saved) {
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(saved))
    } catch {
      /* storage full or blocked: the session still works until the tab is reloaded */
    }
  }

  function clearStorage() {
    try {
      store.removeItem(STORAGE_KEY)
    } catch {
      /* nothing to clear */
    }
  }

  // --- other tabs ------------------------------------------------------------------------------

  function onClaimMessage(event: { data: unknown }) {
    const m = event.data as { type?: string; sid?: string } | null
    if (m && m.type === 'probe' && claimedSid && m.sid === claimedSid) claimChannel?.postMessage({ type: 'alive', sid: claimedSid })
  }

  function claim(sid: string) {
    claimedSid = sid
    if (!claimChannel && deps.channel) {
      claimChannel = deps.channel()
      claimChannel?.addEventListener('message', onClaimMessage)
    }
  }

  function unclaim() {
    claimedSid = null
    if (claimChannel) {
      claimChannel.removeEventListener('message', onClaimMessage)
      claimChannel.close()
      claimChannel = null
    }
  }

  /** true when another open tab answers that it already uses this session. */
  function isInUseElsewhere(sid: string): Promise<boolean> {
    const channel = deps.channel ? deps.channel() : null
    if (!channel) return Promise.resolve(false)
    return new Promise((resolve) => {
      const done = (answer: boolean) => {
        clearTimeout(timer)
        channel.removeEventListener('message', onAnswer)
        channel.close()
        resolve(answer)
      }
      const onAnswer = (event: { data: unknown }) => {
        const m = event.data as { type?: string; sid?: string } | null
        if (m && m.type === 'alive' && m.sid === sid) done(true)
      }
      const timer = setTimeout(() => done(false), probeMs)
      channel.addEventListener('message', onAnswer)
      channel.postMessage({ type: 'probe', sid })
    })
  }

  // --- HTTP ------------------------------------------------------------------------------------

  async function send(path: string, opts: RequestOptions, token: string | null): Promise<Response> {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json'
    if (token) headers.Authorization = `Bearer ${token}`
    try {
      return await deps.fetch(apiUrl(deps.baseUrl, path), {
        method: opts.method ?? 'GET',
        headers,
        body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
        signal: opts.signal,
        credentials: 'omit',
        cache: 'no-store',
      })
    } catch (error) {
      throw toApiError(error)
    }
  }

  async function parse<T>(response: Response): Promise<T> {
    if (!response.ok) throw await errorFromResponse(response)
    if (response.status === 204) return undefined as T
    try {
      return (await response.json()) as T
    } catch {
      throw new ApiError('The server sent an unreadable answer.', response.status, { code: 'bad_response' })
    }
  }

  function end(reason: EndReason) {
    access = null
    clearStorage()
    unclaim()
    for (const listener of listeners) listener(reason)
  }

  /** The one refresh in flight, shared by every caller. Resolves with the new access token. */
  function refreshOnce(): Promise<string> {
    if (refreshPromise) return refreshPromise
    if (closingPromise) return Promise.reject(sessionEnded())
    const saved = read()
    if (!saved) return Promise.reject(sessionEnded())
    refreshPromise = (async () => {
      const response = await send('/auth/refresh/', { method: 'POST', body: { refresh: saved.refresh }, auth: false }, null)
      if (!response.ok) {
        const error = await errorFromResponse(response)
        if (response.status === 401) end('expired') // the refresh token is spent, expired or revoked
        throw error
      }
      const pair = await parse<TokenPair>(response)
      const latest = read() ?? saved
      write({ ...latest, refresh: pair.refresh }) // saved first: the old token is already dead
      access = pair.access
      return pair.access
    })().finally(() => {
      refreshPromise = null
    })
    return refreshPromise
  }

  async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
    const auth = opts.auth !== false
    const used = auth ? access : null
    let response = await send(path, opts, used)
    if (response.status === 401 && auth) {
      let token: string | null = null
      if (access && access !== used) {
        token = access // someone else refreshed after this request was sent
      } else {
        try {
          token = await refreshOnce()
        } catch (error) {
          // 401: refreshOnce has already ended the session. Offline or a server error: the session
          // is kept, and the caller sees the failure and may try again.
          throw toApiError(error)
        }
      }
      response = await send(path, opts, token) // the one retry
      if (response.status === 401) {
        const error = await errorFromResponse(response)
        end('expired')
        throw error
      }
    }
    return parse<T>(response)
  }

  // --- public ----------------------------------------------------------------------------------

  async function login(email: string, password: string): Promise<void> {
    const pair = await request<TokenPair>('/auth/login/', { method: 'POST', body: { email, password }, auth: false })
    const sid = newId()
    write({ v: 1, refresh: pair.refresh, companyId: null, sid })
    access = pair.access
    claim(sid)
  }

  /**
   * On start: reuse this tab's saved session, if any. A failed refresh ends it ('expired').
   * Called again in the same tab (a retry after the account failed to load), it finds the session
   * this tab already holds: no duplicate check (this tab would answer its own probe), no refresh.
   */
  async function restore(): Promise<RestoreResult> {
    const saved = read()
    if (!saved) return 'none'
    const ownedHere = claimedSid !== null && claimedSid === saved.sid
    if (!ownedHere && (await isInUseElsewhere(saved.sid))) {
      clearStorage() // only this tab's copy; the original tab keeps its own sessionStorage
      return 'duplicate'
    }
    if (ownedHere && access !== null) return 'restored'
    await refreshOnce()
    claim(saved.sid)
    return 'restored'
  }

  function logout(): Promise<void> {
    if (closingPromise) return closingPromise
    closingPromise = (async () => {
      if (refreshPromise) {
        try {
          await refreshPromise // so the NEWEST refresh token is the one revoked
        } catch {
          /* already ended */
        }
      }
      const saved = read()
      access = null
      clearStorage()
      unclaim()
      if (saved) {
        try {
          await send('/auth/logout/', { method: 'POST', body: { refresh: saved.refresh }, auth: false }, null)
        } catch {
          /* signed out locally whatever the server says */
        }
      }
      for (const listener of listeners) listener('logout')
    })().finally(() => {
      closingPromise = null
    })
    return closingPromise
  }

  return {
    request,
    login,
    restore,
    logout,
    isSignedIn: () => access !== null,
    hasSavedSession: () => read() !== null,
    getCompanyId: () => read()?.companyId ?? null,
    setCompanyId(companyId: string | null) {
      const saved = read()
      if (saved) write({ ...saved, companyId })
    },
    onEnded(listener: (reason: EndReason) => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    /** Closes the BroadcastChannel (tests, hot reload). */
    dispose() {
      unclaim()
      listeners.clear()
    },
  }
}

export type Session = ReturnType<typeof createSession>
