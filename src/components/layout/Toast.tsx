import { useEffect } from 'react'
import { useUiStore } from '@/stores/ui.store'

export function Toast() {
  const message = useUiStore((s) => s.toast)
  const action = useUiStore((s) => s.toastAction)
  const show = useUiStore((s) => s.showToast)

  useEffect(() => {
    if (!message) return
    const id = window.setTimeout(() => show(null), action ? 6000 : 3000)
    return () => window.clearTimeout(id)
  }, [message, action, show])

  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed bottom-6 left-1/2 z-[70] -translate-x-1/2">
      {message && (
        <div className="pointer-events-auto flex items-center gap-3 rounded-lg border border-line bg-surface px-4 py-2 text-xs text-ink shadow-soft">
          {message}
          {action && (
            <button type="button" onClick={() => { action.onClick(); show(null) }} className="font-semibold text-brand hover:underline">{action.label}</button>
          )}
        </div>
      )}
    </div>
  )
}
