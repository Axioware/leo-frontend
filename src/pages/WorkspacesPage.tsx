import { useState } from 'react'
import { Building2, ChevronRight } from 'lucide-react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { AuthLayout, AuthMessage } from '@/components/auth/AuthLayout'
import { SessionLoading } from '@/components/auth/SessionLoading'
import { toApiError } from '@/services/api/errors'
import { safeNextPath } from '@/services/api/url'
import { isOpenable, isSuspended } from '@/services/api/workspaces'
import { useAuthStore } from '@/stores/auth.store'
import { cn } from '@/lib/utils'

export default function WorkspacesPage() {
  const status = useAuthStore((s) => s.status)
  const workspaces = useAuthStore((s) => s.workspaces)
  const current = useAuthStore((s) => s.context?.company.id ?? null)
  const message = useAuthStore((s) => s.message)
  const user = useAuthStore((s) => s.user)
  const selectWorkspace = useAuthStore((s) => s.selectWorkspace)
  const logout = useAuthStore((s) => s.logout)
  const [params] = useSearchParams()
  const next = safeNextPath(params.get('next'))
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (status === 'disabled' || status === 'ready') return <Navigate to={next} replace />
  if (status === 'booting' || status === 'unavailable') return <SessionLoading />
  if (status === 'signedOut') return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />

  const open = async (id: string) => {
    setBusy(id)
    setError(null)
    try {
      await selectWorkspace(id)
    } catch (e) {
      setError(toApiError(e).detail)
    } finally {
      setBusy(null)
    }
  }

  const signOut = (
    <button type="button" onClick={() => void logout()} className="h-9 w-full rounded-lg border border-line text-xs">
      Sign out{user ? ` (${user.email})` : ''}
    </button>
  )

  if (status === 'noWorkspace') {
    return (
      <AuthLayout title="No workspace" subtitle="Your account is not a member of any workspace yet. Ask an Admin to invite you.">
        {signOut}
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Choose a workspace" subtitle={user ? `Signed in as ${user.email}` : undefined}>
      {message && <AuthMessage>{message}</AuthMessage>}
      {error && <AuthMessage tone="error">{error}</AuthMessage>}
      <ul className="space-y-2">
        {workspaces.map((w) => {
          const usable = isOpenable(w)
          return (
            <li key={w.id}>
              <button
                type="button"
                disabled={!usable || busy !== null}
                onClick={() => void open(w.id)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-lg border border-line bg-paper px-3 py-2.5 text-left text-xs hover:bg-ink/5 disabled:cursor-not-allowed disabled:opacity-50',
                  current === w.id && 'border-brand',
                )}
              >
                <Building2 className="size-4 shrink-0 text-muted" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-ink">{w.name}</span>
                  {isSuspended(w) && <span className="block text-[10px] text-muted">Suspended</span>}
                </span>
                {busy === w.id ? <span className="text-[10px] text-muted">Opening…</span> : <ChevronRight className="size-4 text-muted" aria-hidden />}
              </button>
            </li>
          )
        })}
      </ul>
      {signOut}
    </AuthLayout>
  )
}
