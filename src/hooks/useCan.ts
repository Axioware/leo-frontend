import { env } from '@/lib/env'
import { useAuthStore } from '@/stores/auth.store'

/**
 * Whether the signed-in member has a permission in the open workspace, as the server reported it
 * (GET /companies/{id}/me/). `value` checks a choice permission, for example useCan('leads.view', 'all').
 * Display only: the server enforces every permission itself.
 *
 * In demo mode (no backend) everything is allowed, as before. Not used by CRM screens yet (F0a).
 */
export function useCan(code: string, value?: string): boolean {
  const permission = useAuthStore((s) => s.context?.permissions[code])
  if (!env.authEnabled) return true
  if (permission === undefined || permission === false) return false
  if (value !== undefined) return permission === value
  return permission !== 'none'
}
