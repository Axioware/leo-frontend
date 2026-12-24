import { Navigate, useLocation } from 'react-router-dom'
import { SessionLoading } from '@/components/auth/SessionLoading'
import { AppShell } from '@/components/layout/AppShell'
import { useAuthStore } from '@/stores/auth.store'

/**
 * Wraps the app shell. Demo mode (no backend configured): renders it as before. Otherwise only a
 * signed-in user with an open workspace gets it; everyone else goes to sign-in or the workspace
 * list, and comes back to the page they asked for.
 */
export function RequireAuth() {
  const status = useAuthStore((s) => s.status)
  const { pathname, search } = useLocation()
  const next = encodeURIComponent(`${pathname}${search}`)
  if (status === 'disabled' || status === 'ready') return <AppShell />
  if (status === 'booting' || status === 'unavailable') return <SessionLoading />
  if (status === 'choosingWorkspace' || status === 'noWorkspace') return <Navigate to={`/workspaces?next=${next}`} replace />
  return <Navigate to={`/login?next=${next}`} replace />
}
