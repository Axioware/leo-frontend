/**
 * `VITE_API_BASE_URL` convention: the backend ORIGIN only, for example `http://localhost:8000` or
 * `https://api.example.com`. No path, no trailing slash needed. The client adds `/api/v1` itself.
 *
 * To make a mistaken value harmless, trailing slashes are dropped and a trailing `/api/v1` is
 * removed, so `/api/v1` always appears exactly once in a request URL.
 *
 * Empty (the default) means "no backend": the app runs as the frontend-only demo.
 */
export const API_PREFIX = '/api/v1'

export function normalizeBase(raw: string | undefined | null): string {
  let base = (raw ?? '').trim()
  while (base.endsWith('/')) base = base.slice(0, -1)
  if (base.toLowerCase().endsWith(API_PREFIX)) base = base.slice(0, -API_PREFIX.length)
  while (base.endsWith('/')) base = base.slice(0, -1)
  return base
}

/** `path` is relative to `/api/v1` and starts with `/`, for example `/auth/me/`. */
export function apiUrl(base: string, path: string): string {
  if (!path.startsWith('/')) throw new Error(`API paths must start with "/": ${path}`)
  if (path.startsWith(`${API_PREFIX}/`)) throw new Error(`API paths are relative to ${API_PREFIX}: ${path}`)
  return `${base}${API_PREFIX}${path}`
}

/**
 * Turns a URL the backend returned (for example a pagination `next` link) back into a path
 * relative to `/api/v1`, but only if it points at the configured backend: same origin, under its
 * `/api/v1/`, no credentials in the URL. A relative link is resolved against the backend first.
 * Returns null for anything else, so the caller never sends the session's token elsewhere.
 */
export function apiPathFromUrl(base: string, url: string): string | null {
  let expected: URL
  let target: URL
  try {
    expected = new URL(`${base}${API_PREFIX}/`)
    target = new URL(url, expected)
  } catch {
    return null
  }
  if (target.protocol !== 'http:' && target.protocol !== 'https:') return null
  if (target.origin !== expected.origin || target.username || target.password) return null
  if (!target.pathname.startsWith(expected.pathname)) return null
  return `/${target.pathname.slice(expected.pathname.length)}${target.search}`
}

/** A same-site path that is safe to navigate to after sign-in (never another origin). */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/'
  if (next.startsWith('/login') || next.startsWith('/workspaces')) return '/'
  return next
}
