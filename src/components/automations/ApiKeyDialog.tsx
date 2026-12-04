import { useState } from 'react'
import { MaskedSecret } from '@/components/admin/MaskedSecret'
import { inputCls } from '@/components/forms/FormField'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { apiPermissions, fakeKey } from '@/mocks/admin'
import { useAutomationsStore } from '@/stores/automations.store'
import { useUiStore } from '@/stores/ui.store'
import type { ApiKey } from '@/types/admin'

/** Create (shows the fake key once) or edit access. */
export function ApiKeyDialog({ open, onOpenChange, editing }: { open: boolean; onOpenChange: (o: boolean) => void; editing: ApiKey | null }) {
  const upsert = useAutomationsStore((s) => s.upsert)
  const toast = useUiStore((s) => s.showToast)
  const [name, setName] = useState(editing?.name ?? '')
  const [perms, setPerms] = useState<string[]>(editing?.perms ?? ['read'])
  const [created, setCreated] = useState<ApiKey | null>(null)
  const toggle = (p: string) => setPerms((x) => (x.includes(p) ? x.filter((y) => y !== p) : [...x, p]))
  const save = () => {
    if (editing) { upsert('apiKeys', { ...editing, name, perms }); toast('Simulated: access updated locally.'); onOpenChange(false); return }
    const k: ApiKey = { id: `k_${Date.now()}`, name, perms, secret: fakeKey(Date.now() % 99999), createdAt: Date.now(), by: 'Alex Morgan', lastUsed: 'never', revoked: false }
    upsert('apiKeys', k); setCreated(k); toast('Simulated: demo key created. It is not a real key.')
  }
  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setCreated(null) }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg"><DialogTitle>{created ? 'Key created' : editing ? 'Edit access' : 'New API key'}</DialogTitle><DialogDescription>{created ? 'This is shown once. It is a fake demo string and works nowhere.' : 'Pick what this key may do.'}</DialogDescription>
        {created ? <><MaskedSecret label="API key" value={created.secret} /><button type="button" onClick={() => onOpenChange(false)} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">Done</button></> : (<>
          <input aria-label="Key name" placeholder="Key name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          <fieldset><legend className="text-eyebrow mb-1">Permissions</legend><div className="grid gap-1 sm:grid-cols-2">{apiPermissions.map((p) => <label key={p} className="flex items-center gap-2 rounded-md px-2 py-1 text-xs hover:bg-ink/5"><input type="checkbox" checked={perms.includes(p)} onChange={() => toggle(p)} className="accent-[var(--brand-strong)]" />{p}</label>)}</div></fieldset>
          <div className="flex justify-end gap-2"><button type="button" onClick={() => onOpenChange(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button><button type="button" disabled={!name.trim() || perms.length === 0} onClick={save} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">{editing ? 'Save access' : 'Create key'}</button></div></>)}
      </DialogContent>
    </Dialog>
  )
}
