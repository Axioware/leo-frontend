import { useState } from 'react'
import { InfoCallout } from '@/components/admin/InfoCallout'
import { SaveBar } from '@/components/admin/SaveBar'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { SimulatedActionButton } from '@/components/admin/SimulatedActionButton'
import { Switch } from '@/components/admin/ToggleRow'
import { useProfileStore } from '@/stores/profile.store'

export function AvailabilityForm() {
  const saved = useProfileStore((s) => s.availability)
  const patch = useProfileStore((s) => s.patch)
  const [a, setA] = useState(saved)
  return <div className="space-y-4"><SettingsCard title="My availability" description="When sellers can book you."><label className="flex items-center gap-2 text-xs"><Switch checked={a.own} onChange={(own) => setA({ ...a, own })} label="Use my own hours" />Use my own hours instead of the workspace hours</label>
    {a.own && Object.entries(a.days).map(([d, v]) => <div key={d} className="flex items-center gap-3 text-xs"><span className="w-10">{d}</span><Switch checked={v.on} onChange={(on) => setA({ ...a, days: { ...a.days, [d]: { ...v, on } } })} label={`${d} available`} /><input type="time" aria-label={`${d} from`} value={v.open} disabled={!v.on} onChange={(e) => setA({ ...a, days: { ...a.days, [d]: { ...v, open: e.target.value } } })} className="h-8 rounded-md border border-line bg-paper px-2 disabled:opacity-40" />–<input type="time" aria-label={`${d} to`} value={v.close} disabled={!v.on} onChange={(e) => setA({ ...a, days: { ...a.days, [d]: { ...v, close: e.target.value } } })} className="h-8 rounded-md border border-line bg-paper px-2 disabled:opacity-40" /></div>)}</SettingsCard>
    <SaveBar dirty={JSON.stringify(a) !== JSON.stringify(saved)} onSave={() => patch({ availability: a })} /></div>
}

export function MyLinePanel() {
  const saved = useProfileStore((s) => s.line)
  const patch = useProfileStore((s) => s.patch)
  const [l, setL] = useState(saved)
  const bad = l.cell !== '' && l.cell.replace(/\D/g, '').length < 10
  return <div className="space-y-4"><SettingsCard title="My line" description="Your cell number rings when someone calls your line. Used for text alerts too."><label className="block space-y-1 text-xs"><span className="text-eyebrow">Cell number</span><input aria-label="Cell number" value={l.cell} onChange={(e) => setL({ ...l, cell: e.target.value })} placeholder="(555) 010-0100" className="h-9 w-full rounded-lg border border-line bg-paper px-2.5" />{bad && <span role="alert" className="text-danger">Enter a 10-digit number</span>}</label>
    <label className="block space-y-1 text-xs"><span className="text-eyebrow">Greeting</span><select aria-label="Greeting" value={l.greeting} onChange={(e) => setL({ ...l, greeting: e.target.value })} className="h-9 w-full rounded-lg border border-line bg-paper px-2"><option>Default</option><option>Custom (simulated)</option></select></label></SettingsCard>
    <SaveBar dirty={JSON.stringify(l) !== JSON.stringify(saved)} disabled={bad} onSave={() => patch({ line: l })} /></div>
}

export function ReferPanel() {
  const refs = useProfileStore((s) => s.referrals)
  const patch = useProfileStore((s) => s.patch)
  const [n, setN] = useState('')
  return <SettingsCard title="Refer a client" description="Invite someone to Atlas. Nothing is sent."><form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (n.trim()) { patch({ referrals: [...refs, { id: `r${Date.now()}`, name: n.trim(), status: 'Invited' }] }); setN('') } }}><input aria-label="Name to refer" value={n} onChange={(e) => setN(e.target.value)} placeholder="Name" className="h-9 flex-1 rounded-lg border border-line bg-paper px-2.5 text-xs" /><button type="submit" className="h-9 rounded-lg bg-brand-strong px-4 text-xs text-white">Invite (simulated)</button></form>
    <ul className="space-y-1 text-xs">{refs.map((r) => <li key={r.id} className="flex justify-between rounded-md bg-paper px-3 py-1.5"><span>{r.name}</span><span className="text-muted">{r.status}</span></li>)}</ul></SettingsCard>
}

export function ProfileConnections() {
  const { accounts, emailAvailable } = useProfileStore()
  const patch = useProfileStore((s) => s.patch)
  return <div className="space-y-4"><InfoCallout variant="warning">No account is truly connected. These are simulated.</InfoCallout>
    <SettingsCard title="Email and calendar accounts">{accounts.map((a) => <p key={a.id} className="flex items-center justify-between rounded-md bg-paper px-3 py-2 text-xs"><span>{a.provider} · {a.email}</span><button type="button" onClick={() => patch({ accounts: accounts.filter((x) => x.id !== a.id) })} className="text-danger hover:underline">Disconnect</button></p>)}
      <div className="flex flex-wrap gap-2">{['Outlook', 'Google', 'iCloud'].map((p) => <SimulatedActionButton key={p} message={`${p} connected. Nothing was sent.`} onDone={() => patch({ accounts: [...accounts, { id: `ac${Date.now()}`, email: `demo.${p.toLowerCase()}@example.invalid`, provider: p }] })}>Connect {p}</SimulatedActionButton>)}</div>
      <label className="flex items-center gap-2 text-xs"><Switch checked={emailAvailable} onChange={(b) => patch({ emailAvailable: b })} label="Email availability" />Show me as available by email</label></SettingsCard></div>
}
