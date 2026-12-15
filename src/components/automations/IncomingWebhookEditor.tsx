import { useState } from 'react'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { CopyField } from '@/components/admin/CopyField'
import { FlowDiagram } from '@/components/admin/FlowDiagram'
import { MaskedSecret } from '@/components/admin/MaskedSecret'
import { RadioCardGroup } from '@/components/admin/RadioCardGroup'
import { SegmentedField } from '@/components/admin/SegmentedField'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { DeliveryLogTable } from '@/components/automations/DeliveryLogTable'
import { FieldMappingDialog } from '@/components/automations/FieldMappingDialog'
import { FormField, inputCls } from '@/components/forms/FormField'
import { stageLabel } from '@/lib/boards'
import { fakeUrl, sampleJson } from '@/mocks/admin'
import { useAutomationsStore } from '@/stores/automations.store'
import { useUiStore } from '@/stores/ui.store'
import type { Webhook } from '@/types/admin'

const statusHelp = { draft: 'Draft: the URL accepts nothing yet.', active: 'Active: every delivery makes a lead.', paused: 'Paused: deliveries are refused until you resume.' }

export function IncomingWebhookEditor({ hook, onDeleted }: { hook: Webhook; onDeleted: () => void }) {
  const { upsert, remove } = useAutomationsStore.getState()
  const deliveries = useAutomationsStore((s) => s.deliveries).filter((d) => d.webhookId === hook.id)
  const hooks = useAutomationsStore((s) => s.webhooks)
  const toast = useUiStore((s) => s.showToast)
  const [map, setMap] = useState(false)
  const [rotate, setRotate] = useState(false)
  const [del, setDel] = useState(false)
  const set = (p: Partial<Webhook>) => upsert('webhooks', { ...hook, ...p })
  const test = () => { upsert('deliveries', { id: `dv_${Date.now()}`, at: Date.now(), webhookId: hook.id, status: 'Lead created (test)', who: 'Test Lead', phone: '(555) 010-0000', address: '1 Example Lane', source: 'test', leadId: null }); toast('Simulated: test lead added to the log. No request was made.') }
  return (
    <div className="space-y-4">
      <SettingsCard title="Where each new lead goes"><FlowDiagram nodes={[{ label: 'Comes in', title: 'Live', detail: 'Makes a lead every time' }, { label: 'Credited to', title: hook.vendor || 'No vendor', detail: hook.source }, { label: 'Lands in', title: stageLabel(hook.landsIn) }, { label: 'Goes to', title: 'Round robin', detail: "Your team's rotation" }]} /><p className="text-[11px] text-muted">Deliveries go through the same intake as webforms: the rotation, lead filters and lead alerts all apply.</p></SettingsCard>
      <SettingsCard title="Endpoint">
        <FormField label="Endpoint Name"><input aria-label="Endpoint name" value={hook.name} onChange={(e) => set({ name: e.target.value })} className={inputCls} /></FormField>
        <SegmentedField label="Status" value={hook.status} onChange={(status) => set({ status })} options={[{ value: 'draft', label: 'Draft' }, { value: 'active', label: 'Active' }, { value: 'paused', label: 'Paused' }]} hint={statusHelp[hook.status]} />
        <RadioCardGroup label="What it does" value={hook.action} onChange={(action) => set({ action })} columns={3} options={[{ value: 'create', label: 'Create a lead' }, { value: 'add', label: 'Add to an existing lead' }, { value: 'dispo', label: 'Add to the Operations Database' }]} />
        <FormField label="Webhook URL"><CopyField label="Webhook URL" value={hook.url} action={<button type="button" onClick={() => setRotate(true)} className="h-9 rounded-lg border border-line px-3 text-xs hover:bg-ink/10">Rotate URL</button>} /></FormField>
        <FormField label="Header key (optional)"><MaskedSecret label="header key" value={hook.header || 'demo-hdr-none'} showLabel="Show header key" /></FormField>
        <p className="text-xs text-muted">Where leads go: Vendor <b>{hook.vendor}</b> · Source <b>{hook.source}</b> · Lands in <b>{stageLabel(hook.landsIn)}</b></p>
        <div className="flex flex-wrap items-center gap-3 text-xs"><span>Field mapping: {hook.fields.length} fields mapped</span><button type="button" onClick={() => setMap(true)} className="text-brand hover:underline">Edit field mapping</button>
          <button type="button" onClick={test} className="ml-auto h-9 rounded-lg border border-line px-3 hover:bg-ink/10">Send test lead</button><button type="button" onClick={() => setDel(true)} className="h-9 rounded-lg border border-danger/50 px-3 text-danger">Delete endpoint</button></div>
      </SettingsCard>
      <SettingsCard title="Recent deliveries" description="The 5 newest deliveries on this endpoint."><DeliveryLogTable rows={deliveries} hooks={hooks} limit={5} /></SettingsCard>
      <details className="rounded-xl border border-line bg-surface p-4 text-xs"><summary className="cursor-pointer font-semibold">Payload format</summary><pre className="mt-3 overflow-x-auto rounded-lg bg-paper p-3 font-mono text-[11px]">{sampleJson}</pre></details>
      <FieldMappingDialog key={String(map)} open={map} onOpenChange={setMap} fields={hook.fields} onSave={(fields) => set({ fields })} />
      <ConfirmDialog open={rotate} onOpenChange={setRotate} title="Rotate this URL?" description="Generates another fake demo URL. The old one stops working (locally)." confirmLabel="Rotate URL" onConfirm={() => { set({ url: fakeUrl(Date.now() % 9999) }); toast('Simulated: a new demo URL was generated.') }} />
      <ConfirmDialog open={del} onOpenChange={setDel} title="Delete this endpoint?" description="Past deliveries stay in the log." confirmLabel="Delete endpoint" onConfirm={() => { remove('webhooks', hook.id); onDeleted() }} />
    </div>
  )
}
