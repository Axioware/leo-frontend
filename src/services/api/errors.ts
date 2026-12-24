/**
 * The backend answers errors as `{detail, code}`, plus `fields` (validation) and `current_version`
 * (version conflicts). `ApiError` keeps only those, never the request, its headers or its body,
 * so a token can never end up in an error message or a log.
 *
 * Relative imports only (no `@/` alias): this module is also loaded by the Node test runner.
 */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly detail: string
  readonly fields?: Record<string, unknown>
  readonly currentVersion?: number
  readonly retryAfter?: number

  constructor(
    message: string,
    status = 0,
    extra: { code?: string; fields?: Record<string, unknown>; currentVersion?: number; retryAfter?: number } = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = extra.code ?? (status === 0 ? 'network_error' : 'error')
    this.detail = message
    this.fields = extra.fields
    this.currentVersion = extra.currentVersion
    this.retryAfter = extra.retryAfter
  }
}

const FALLBACK: Record<number, string> = {
  400: 'The request was not accepted.',
  401: 'Your session has ended. Sign in again.',
  403: 'You do not have access to this.',
  404: 'Not found.',
  409: 'This was changed by someone else. Reload and try again.',
  429: 'Too many requests. Try again later.',
}

/** Builds an ApiError from a failed response, reading only the response. */
export async function errorFromResponse(response: Response): Promise<ApiError> {
  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    body = null
  }
  const data = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  const retry = Number(response.headers.get('Retry-After'))
  const detail = typeof data.detail === 'string' && data.detail ? data.detail : (FALLBACK[response.status] ?? 'Something went wrong.')
  return new ApiError(detail, response.status, {
    code: typeof data.code === 'string' ? data.code : undefined,
    fields: data.fields && typeof data.fields === 'object' ? (data.fields as Record<string, unknown>) : undefined,
    currentVersion: typeof data.current_version === 'number' ? data.current_version : undefined,
    retryAfter: Number.isFinite(retry) && retry > 0 ? retry : undefined,
  })
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  if (error instanceof Error && error.name === 'AbortError') return new ApiError('The request was cancelled.', 0, { code: 'aborted' })
  return new ApiError("Can't reach the server. Check your connection and try again.", 0)
}
