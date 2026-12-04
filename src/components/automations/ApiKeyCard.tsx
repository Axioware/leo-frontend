import { useState } from 'react'
import { format } from 'date-fns'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { ChipList } from '@/components/admin/ChipList'
import { fakeKey } from '@/mocks/admin'
import { useAutomationsStore } from '@/stores/automations.store'
import { useUiStore } from '@/stores/ui.store'
import type { ApiKey } from '@/types/admin'

export function ApiKeyCard({ k, onEdit }: { k: ApiKey; onEdit: () => void }) {
  const { upsert, remove } = useAutomationsStore.getState()
  const toast = useUiStore((s) => s.showToast)
  const [ask, setAsk] = useState<null | 'rotate' | 'revoke' | 'delete'>(null)
  const btn = 'h-8 rounded-lg border border-line px-3 text-xs hover:bg-ink/10'
  return (
    <SettingsCard title={k.name} description={`${k.revoked ? 'Revoked' : `Used ${k.lastUsed}`} · ${k.perms.slice(0, 2).map((p) => p[0].toUpperCase() + p.slice(1)).join(', ')}${k.perms.length > 2 ? ` +${k.perms.length - 2}` : ''}`}>
      <ChipList items={k.perms} />
      <code className="block rounded-lg border border-line bg-paper px-3 py-2 font-mono text-[11px]">{k.secret.slice(0, 13)}{'•'.repeat(16)}</code>
      <p className="text-[11px] text-muted">The rest of the key is hidden. Used {k.lastUsed} · made by {k.by} · {format(k.createdAt, 'MMM d, yyyy')} · Add contacts certified by Alex Morgan · 0 added</p>
      <div className="flex flex-wrap gap-2"><button type="button" onClick={onEdit} className={btn}>Edit access</button><button type="button" onClick={() => setAsk('rotate')} className={btn}>Rotate</button><button type="button" onClick={() => setAsk('revoke')} className={btn}>Revoke</button><button type="button" onClick={() => setAsk('delete')} className={`${btn} border-danger/50 text-danger`}>Delete</button></div>
      <ConfirmDialog open={!!ask} onOpenChange={(o) => !o && setAsk(null)} title={`${ask === 'rotate' ? 'Rotate' : ask === 'revoke' ? 'Revoke' : 'Delete'} this key?`} description="Local only. Nothing outside this browser changes." confirmLabel={ask === 'rotate' ? 'Rotate' : ask === 'revoke' ? 'Revoke' : 'Delete'}
        onConfirm={() => { if (ask === 'rotate') { upsert('apiKeys', { ...k, secret: fakeKey(Date.now() % 99999) }); toast('Simulated: another fake key was generated.') } else if (ask === 'revoke') upsert('apiKeys', { ...k, revoked: true }); else remove('apiKeys', k.id) }} />
    </SettingsCard>
  )
}
