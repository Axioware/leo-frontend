import { useState } from 'react'
import { InfoCallout } from '@/components/admin/InfoCallout'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { useSettingsStore } from '@/stores/settings.store'
import { useUiStore } from '@/stores/ui.store'

const providers = ['Provider A', 'Provider B', 'Provider C', 'Provider D']

export default function ConnectionsTab() {
  const current = useSettingsStore((s) => s.provider)
  const patch = useSettingsStore((s) => s.patch)
  const toast = useUiStore((s) => s.showToast)
  const [token, setToken] = useState('')
  return (
    <>
      <InfoCallout variant="warning">No real service is connected. Tokens typed here are never stored or sent.</InfoCallout>
      <SettingsCard title="Import your CRM" description="Pick the system you are moving from.">
        <ul className="space-y-2">{providers.map((p) => (
          <li key={p} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-xs"><span className="font-medium">{p}</span>
            {current === p ? <button type="button" onClick={() => { patch({ provider: null }); toast(`Simulated: disconnected ${p}. Nothing was changed.`) }} className="text-danger hover:underline">Disconnect</button>
              : <span className="flex items-center gap-2"><input type="password" aria-label={`${p} token`} value={token} onChange={(e) => setToken(e.target.value)} placeholder="Paste a token" className="h-8 w-40 rounded-md border border-line bg-paper px-2" /><button type="button" onClick={() => { patch({ provider: p }); setToken(''); toast(`Simulated: connected ${p}. Nothing was sent.`) }} className="rounded-md bg-brand-strong px-3 py-1.5 text-white">Connect</button></span>}</li>
        ))}</ul>
      </SettingsCard>
    </>
  )
}
