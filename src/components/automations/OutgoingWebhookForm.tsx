import { useState } from 'react'
import { z } from 'zod'
import { InfoCallout } from '@/components/admin/InfoCallout'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { FormField, inputCls } from '@/components/forms/FormField'
import { useAutomationsStore } from '@/stores/automations.store'
import { useUiStore } from '@/stores/ui.store'
import type { Webhook } from '@/types/admin'

const formats: { v: Webhook['format']; l: string; d: string }[] = [{ v: 'json', l: 'Atlas JSON', d: 'A plain JSON body for your own system.' }, { v: 'discord', l: 'Discord', d: 'A message for a channel webhook.' }, { v: 'slack', l: 'Slack', d: 'A message for an incoming webhook.' }, { v: 'gchat', l: 'Google Chat', d: 'A card for a space webhook.' }]
const eventsAll = ['Lead created', 'Card moved to a column', 'Appointment booked', 'Contract signed']
const schema = z.object({ url: z.string().startsWith('https://', 'Must start with https://').min(12, 'Paste the address it sends to'), name: z.string().trim().min(1, 'Name it'), events: z.array(z.string()).min(1) })

export function OutgoingWebhookForm({ onDone }: { onDone: (id?: string) => void }) {
  const upsert = useAutomationsStore((s) => s.upsert)
  const toast = useUiStore((s) => s.showToast)
  const [f, setF] = useState<{ format: Webhook['format']; url: string; name: string; events: string[] }>({ format: 'json', url: '', name: '', events: [] })
  const parsed = schema.safeParse(f)
  const urlErr = f.url && !parsed.success ? parsed.error.issues.find((i) => i.path[0] === 'url')?.message : undefined
  return (
    <SettingsCard title="New outgoing webhook" description="Pick how it sends first, so the address it asks for fits. Nothing sends until you pick when it sends.">
      <fieldset className="space-y-1.5"><legend className="text-eyebrow">Sends as</legend><div className="grid gap-2 sm:grid-cols-2">{formats.map((x) => <label key={x.v} className={`flex cursor-pointer gap-2 rounded-xl border p-3 text-xs ${f.format === x.v ? 'border-brand bg-brand/10' : 'border-line'}`}><input type="radio" name="fmt" checked={f.format === x.v} onChange={() => setF({ ...f, format: x.v })} className="mt-0.5 accent-[var(--brand-strong)]" /><span><b>{x.l}</b><span className="block text-[11px] text-muted">{x.d}</span></span></label>)}</div></fieldset>
      <FormField label="Where it sends" error={urlErr} hint="Use https. Do not send personal data to a system you do not trust."><input aria-label="Where it sends" placeholder="https://their-system.example.invalid/atlas" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} className={inputCls} /></FormField>
      <FormField label="Name"><input aria-label="Webhook name" placeholder="Ops Slack relay" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={inputCls} /></FormField>
      <FormField label="When it sends"><span className="flex flex-wrap gap-1.5">{eventsAll.map((e) => <label key={e} className="flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-xs"><input type="checkbox" checked={f.events.includes(e)} onChange={() => setF({ ...f, events: f.events.includes(e) ? f.events.filter((x) => x !== e) : [...f.events, e] })} className="accent-[var(--brand-strong)]" />{e}</label>)}</span></FormField>
      {f.events.length === 0 && <InfoCallout variant="warning">Sends nothing yet. Pick when it sends.</InfoCallout>}
      <div className="flex items-center justify-end gap-2">{!parsed.success && f.url.length < 12 && <span className="mr-auto text-[11px] text-danger">Paste the address it sends to.</span>}
        <button type="button" onClick={() => onDone()} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button>
        <button type="button" disabled={!parsed.success} onClick={() => { const id = `wh_${Date.now()}`; upsert('webhooks', { id, direction: 'out', name: f.name, status: 'draft', action: 'create', url: f.url, header: '', vendor: '', source: '', landsIn: '', fields: [], format: f.format, events: f.events, createdAt: Date.now() }); toast('Simulated: webhook saved. No request is ever made in the demo.'); onDone(id) }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Create webhook</button></div>
    </SettingsCard>
  )
}
