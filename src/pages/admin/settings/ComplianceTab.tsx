import { useState } from 'react'
import { format } from 'date-fns'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { SaveBar } from '@/components/admin/SaveBar'
import { ToggleRow } from '@/components/admin/ToggleRow'
import { useSettingsStore } from '@/stores/settings.store'
import type { ImportRecord } from '@/types/admin'

function Imports() {
  const imports = useSettingsStore((s) => s.imports)
  const [open, setOpen] = useState<ImportRecord | null>(null)
  return (
    <SettingsCard title="Imports" description="Every list upload, with who did it and from where.">
      <div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="text-thead text-left"><th className="p-2">When</th><th className="p-2">Who</th><th className="p-2">Into</th><th className="p-2">File</th><th className="p-2">Records</th><th className="p-2" /></tr></thead>
        <tbody>{imports.map((r) => <tr key={r.id} className="border-t border-line"><td className="p-2">{format(r.at, 'MMM d, yyyy')}</td><td className="p-2">{r.who}</td><td className="p-2">{r.into}</td><td className="p-2">{r.file}</td><td className="p-2 tabular-nums">{r.records}</td><td className="p-2 text-right"><button type="button" onClick={() => setOpen(r)} className="text-brand hover:underline">Open</button></td></tr>)}</tbody></table></div>
      <Dialog open={!!open} onOpenChange={(o) => { if (!o) setOpen(null) }}><DialogContent className="sm:max-w-md"><DialogTitle>Import details</DialogTitle>{open && <dl className="grid grid-cols-2 gap-2 text-xs"><dt className="text-muted">Who</dt><dd>{open.who} ({open.email})</dd><dt className="text-muted">IP address</dt><dd className="tabular-nums">{open.ip}</dd><dt className="text-muted">From</dt><dd>{open.from}</dd><dt className="text-muted">File</dt><dd>{open.file}</dd><dt className="text-muted">Records</dt><dd>{open.records}</dd></dl>}</DialogContent></Dialog>
    </SettingsCard>
  )
}

function Messaging() {
  const [v, setV] = useState({ stop: true, quiet: true, optin: false })
  const [saved, setSaved] = useState(v)
  return <div className="space-y-4"><SettingsCard title="Automated messaging"><ToggleRow label="Add “Text STOP to opt out.” to first messages" checked={v.stop} onChange={(stop) => setV({ ...v, stop })} /><ToggleRow label="Respect quiet hours" checked={v.quiet} onChange={(quiet) => setV({ ...v, quiet })} /><ToggleRow label="Require opt-in before bulk texts" checked={v.optin} onChange={(optin) => setV({ ...v, optin })} /></SettingsCard><SaveBar dirty={JSON.stringify(v) !== JSON.stringify(saved)} onSave={() => setSaved(v)} /></div>
}

function Policies() {
  const b = useSettingsStore((s) => s.business)
  return <SettingsCard title="Website policies" description="Edit the URLs under Business → Business Information.">{[['Privacy policy', b.privacy], ['Terms of use', b.terms], ['SMS terms', b.smsTerms]].map(([k, u]) => <p key={k} className="flex justify-between rounded-md bg-paper px-3 py-1.5 text-xs"><span>{k}</span><span className="text-muted">{u}</span></p>)}</SettingsCard>
}

function OptOuts() {
  const list = useSettingsStore((s) => s.optOuts)
  const patch = useSettingsStore((s) => s.patch)
  const [v, setV] = useState('')
  return (
    <SettingsCard title="Opt-outs" description="People who asked us to stop. Never contacted again.">
      <ul className="space-y-1 text-xs">{list.map((o) => <li key={o.id} className="flex items-center justify-between rounded-md bg-paper px-3 py-1.5"><span><span className="tabular-nums">{o.value}</span> <span className="text-muted">· {o.source} · {format(o.at, 'MMM d')}</span></span><button type="button" onClick={() => patch({ optOuts: list.filter((x) => x.id !== o.id) })} className="text-danger hover:underline">Remove</button></li>)}</ul>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (v.trim()) { patch({ optOuts: [{ id: `o${Date.now()}`, value: v.trim(), at: Date.now(), source: 'Added by admin' }, ...list] }); setV('') } }}><input aria-label="Add opt-out" value={v} onChange={(e) => setV(e.target.value)} placeholder="Phone or email" className="h-8 flex-1 rounded-md border border-line bg-paper px-2 text-xs" /><button type="submit" className="h-8 rounded-md border border-line px-3 text-xs">Add</button></form>
    </SettingsCard>
  )
}

function Wording() {
  const w = useSettingsStore((s) => s.wording)
  return <SettingsCard title="Certification wording" description="The statement uploaders confirm. Older versions are kept.">{w.map((x, i) => <div key={x.id} className="rounded-lg border border-line p-3 text-xs"><p className="mb-1 text-muted">{x.version} · {x.date}{i === 0 ? ' · Current' : ''}</p>{x.text}</div>)}</SettingsCard>
}

export default function ComplianceTab({ sub }: { sub: string }) {
  return sub === 'messaging' ? <Messaging /> : sub === 'policies' ? <Policies /> : sub === 'opt-outs' ? <OptOuts /> : sub === 'wording' ? <Wording /> : <Imports />
}
