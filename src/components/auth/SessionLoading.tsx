import { brand } from '@/config/brand'
import { useAuthStore } from '@/stores/auth.store'

/** Shown while a saved session is restored, or when the backend could not be reached. */
export function SessionLoading() {
  const status = useAuthStore((s) => s.status)
  const message = useAuthStore((s) => s.message)
  const boot = useAuthStore((s) => s.boot)
  const logout = useAuthStore((s) => s.logout)
  const failed = status === 'unavailable'
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-4 text-center" style={{ background: 'var(--shell-bg)' }}>
      <div className="flex items-center gap-1 text-[22px] leading-none font-semibold text-white">
        {brand.name}
        <span className="mt-1 size-1.5 rounded-full bg-brand" aria-hidden />
      </div>
      {failed ? (
        <div className="max-w-sm space-y-3" role="alert">
          <p className="text-sm text-ink">Your account could not be loaded.</p>
          {message && <p className="text-xs text-muted">{message}</p>}
          <div className="flex justify-center gap-2">
            <button type="button" onClick={() => void boot()} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">Try again</button>
            <button type="button" onClick={() => void logout()} className="h-9 rounded-lg border border-line px-4 text-xs">Sign out</button>
          </div>
        </div>
      ) : (
        <p className="text-xs text-muted" role="status" aria-live="polite">Loading your workspace…</p>
      )}
    </main>
  )
}
