import { useEffect, useRef, useState } from 'react'
import { FolderSync, Loader2 } from 'lucide-react'
import { useSopsStore } from '@/stores/sops.store'
import { useUiStore } from '@/stores/ui.store'

export function ConnectDriveCard() {
  const connected = useSopsStore((s) => s.connected)
  const { connect, disconnect } = useSopsStore.getState()
  const toast = useUiStore((s) => s.showToast)
  const [busy, setBusy] = useState(false)
  const t = useRef<number | null>(null)
  useEffect(() => () => { if (t.current) window.clearTimeout(t.current) }, [])
  const run = () => { setBusy(true); t.current = window.setTimeout(() => { connect(); setBusy(false); toast('Simulated: demo SOP folder connected. No account was linked.') }, 1000) }
  if (connected) return <div className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-xs"><FolderSync className="size-3.5 text-success" aria-hidden />Connected · Demo folder<button type="button" onClick={disconnect} className="ml-auto text-brand hover:underline">Disconnect</button></div>
  return (
    <div className="space-y-2 rounded-xl border border-line bg-surface p-3">
      <p className="flex items-center gap-2 text-sm font-semibold"><FolderSync className="size-4 text-brand" aria-hidden />Connect a document source</p>
      <p className="text-xs text-muted">Let Atlas open the SOP documents you choose. It reads them and never changes them.</p>
      <button type="button" disabled={busy} onClick={run} className="flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-brand-strong text-xs font-medium text-white disabled:opacity-70">{busy && <Loader2 className="size-3.5 motion-safe:animate-spin" aria-hidden />}{busy ? 'Connecting…' : 'Connect'}</button>
    </div>
  )
}
