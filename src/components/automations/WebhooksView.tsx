import { useState } from 'react'
import { Plus } from 'lucide-react'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { DeliveryLogTable } from '@/components/automations/DeliveryLogTable'
import { IncomingWebhookEditor } from '@/components/automations/IncomingWebhookEditor'
import { OutgoingWebhookForm } from '@/components/automations/OutgoingWebhookForm'
import { fakeUrl } from '@/mocks/admin'
import { useAutomationsStore } from '@/stores/automations.store'
import { cn } from '@/lib/utils'

type Sel = { kind: 'log' } | { kind: 'hook'; id: string } | { kind: 'new-out' }

export function WebhooksView() {
  const hooks = useAutomationsStore((s) => s.webhooks)
  const deliveries = useAutomationsStore((s) => s.deliveries)
  const upsert = useAutomationsStore((s) => s.upsert)
  const [sel, setSel] = useState<Sel>({ kind: 'log' })
  const [del, setDel] = useState(false)
  const cur = sel.kind === 'hook' ? hooks.find((h) => h.id === sel.id) : undefined
  const newIn = () => { const id = `wh_${Date.now()}`; upsert('webhooks', { id, direction: 'in', name: 'New incoming', status: 'draft', action: 'create', url: fakeUrl(Date.now() % 9999), header: '', vendor: 'LeadStream', source: 'Web', landsIn: 'a-new', fields: [], format: 'json', events: [], createdAt: Date.now() }); setSel({ kind: 'hook', id }) }
  const btn = 'inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-line text-xs hover:bg-ink/10'
  return (
    <div className="overflow-x-auto"><div className="flex min-w-[720px] flex-row gap-4">
      <aside aria-label="Webhooks" className="w-[230px] shrink-0 space-y-2">
        <button type="button" onClick={newIn} className={btn}><Plus className="size-3.5" aria-hidden />New incoming</button><button type="button" onClick={() => setSel({ kind: 'new-out' })} className={btn}><Plus className="size-3.5" aria-hidden />New outgoing</button>
        <ul className="space-y-1">{hooks.map((h) => <li key={h.id}><button type="button" aria-current={sel.kind === 'hook' && sel.id === h.id} onClick={() => setSel({ kind: 'hook', id: h.id })} className={cn('flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs', sel.kind === 'hook' && sel.id === h.id ? 'bg-brand/15' : 'hover:bg-ink/5')}><span className={cn('size-2 rounded-full', h.status === 'active' ? 'bg-success' : 'bg-muted-2')} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{h.name}</span><span className="block text-[10px] text-muted">{h.direction === 'in' ? 'incoming' : 'outgoing'} · {h.direction === 'in' ? (deliveries.some((d) => d.webhookId === h.id) ? 'last received 1d ago' : 'nothing yet') : h.format}</span></span></button></li>)}
          <li><button type="button" onClick={() => setSel({ kind: 'log' })} className={cn('w-full rounded-lg px-3 py-2 text-left text-xs font-medium', sel.kind === 'log' ? 'bg-brand/15' : 'hover:bg-ink/5')}>Delivery log</button></li></ul>
      </aside>
      <div className="min-w-0 flex-1 space-y-4">
        {sel.kind === 'log' && <SettingsCard title="Delivery log" description="Every delivery from the last 7 days across all endpoints, deleted ones included. Refreshes automatically."><DeliveryLogTable rows={deliveries} hooks={hooks} /></SettingsCard>}
        {sel.kind === 'new-out' && <OutgoingWebhookForm onDone={(id) => setSel(id ? { kind: 'hook', id } : { kind: 'log' })} />}
        {cur?.direction === 'in' && <IncomingWebhookEditor key={cur.id} hook={cur} onDeleted={() => setSel({ kind: 'log' })} />}
        {cur?.direction === 'out' && (
          <SettingsCard title={cur.name} description={`Outgoing · ${cur.format} · ${cur.events.join(', ') || 'Sends nothing yet'}`}>
            <p className="break-all font-mono text-[11px] text-muted">{cur.url}</p><p className="text-[11px] text-muted">No request is ever made in the demo.</p>
            <button type="button" onClick={() => setDel(true)} className="h-9 rounded-lg border border-danger/50 px-3 text-xs text-danger">Delete webhook</button>
            <ConfirmDialog open={del} onOpenChange={setDel} title="Delete this webhook?" description="It stops sending (it never did in the demo)." confirmLabel="Delete" onConfirm={() => { useAutomationsStore.getState().remove('webhooks', cur.id); setSel({ kind: 'log' }) }} />
          </SettingsCard>
        )}
      </div>
    </div></div>
  )
}
