/** Backend auth and workspace payloads (LEO backend, /api/v1). Field names as the API sends them. */

export interface Me {
  id: string
  email: string
  first_name: string
  last_name: string
  full_name: string
  phone: string
  email_verified: boolean
  created_at: string
  last_login: string | null
}

/** Only 'suspended' is refused by the backend; 'trial' (the default for a new company) opens. */
export type CompanyStatus = 'trial' | 'active' | 'suspended' | string
export type AccessLevel = 'admin' | 'user' | 'read_only' | string

/** One entry of GET /auth/me/workspaces/ (active memberships only). */
export interface Workspace {
  id: string
  name: string
  slug: string
  status: CompanyStatus
  timezone: string
  [extra: string]: unknown
}

export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

/** GET /companies/{id}/me/ */
export interface CompanyContext {
  company: { id: string; name: string; slug: string; status: CompanyStatus; timezone: string }
  membership: { id: string; access_level: AccessLevel; joined_at: string | null }
  /** Every permission code: true/false, or the effective choice such as 'own' or 'all'. */
  permissions: Record<string, boolean | string>
}
