import { normalizeBase } from '@/services/api/url'

const apiBaseUrl = normalizeBase(import.meta.env.VITE_API_BASE_URL as string | undefined)

export const env = {
  /**
   * The backend ORIGIN, for example `http://localhost:8000` (see services/api/url.ts). The client
   * adds `/api/v1`. Empty: no backend, the app is the frontend-only demo.
   */
  apiBaseUrl,
  /** Sign-in and route protection are on only when a backend is configured (decision D3). */
  authEnabled: apiBaseUrl !== '',
} as const
