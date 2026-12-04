import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { RadioCardGroup } from '@/components/admin/RadioCardGroup'
import { supportCategories } from '@/mocks/admin'
import { useTeamStore } from '@/stores/team.store'
import { useUiStore } from '@/stores/ui.store'

const MAX = 8000

function NewTicket() {
  const add = useTeamStore((s) => s.addTicket)
  const toast = useUiStore((s) => s.showToast)
  const [cat, setCat] = useState<string>(supportCategories[0][0])
  const [sev, setSev] = useState('Normal')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [shots, setShots] = useState<string[]>([])
  useEffect(() => () => shots.forEach(URL.revokeObjectURL), [shots])
  const ok = subject.trim().length > 0 && body.trim().length > 0
  return (
    <SettingsCard title="New ticket" description="Stays in this browser. Nothing is sent to a support team.">
      <RadioCardGroup label="Category" value={cat} onChange={setCat} options={supportCategories.map(([id, label, description]) => ({ value: id, label, description }))} />
      <label className="block space-y-1 text-xs"><span className="text-eyebrow">Severity</span><select aria-label="Severity" value={sev} onChange={(e) => setSev(e.target.value)} className="h-9 rounded-lg border border-line bg-paper px-2">{['Low', 'Normal', 'High', 'Urgent'].map((s) => <option key={s}>{s}</option>)}</select></label>
      <label className="block space-y-1 text-xs"><span className="text-eyebrow">Subject</span><input aria-label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="h-9 w-full rounded-lg border border-line bg-paper px-2.5" /></label>
      <label className="block space-y-1 text-xs"><span className="text-eyebrow">Details</span><textarea aria-label="Details" rows={6} maxLength={MAX} value={body} onChange={(e) => setBody(e.target.value)} className="w-full rounded-lg border border-line bg-paper p-2.5" /><span className="block text-right text-muted-2">{body.length}/{MAX.toLocaleString()}</span></label>
      <div className="flex flex-wrap items-center gap-2 text-xs"><label className="cursor-pointer rounded-lg border border-line px-3 py-2">Add screenshots (up to 5)<input type="file" accept="image/*" multiple hidden aria-label="Add screenshots" onChange={(e) => setShots((s) => [...s, ...Array.from(e.target.files ?? []).map((f) => URL.createObjectURL(f))].slice(0, 5))} /></label>{shots.map((u) => <img key={u} src={u} alt="Screenshot preview" className="size-12 rounded border border-line object-cover" />)}</div>
      <button type="button" disabled={!ok} onClick={() => { add({ category: cat, severity: sev, subject: subject.trim(), body, shots: [] }); toast('Simulated: ticket saved locally. Nothing was sent.'); setSubject(''); setBody(''); setShots([]) }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-40">Submit ticket</button>
    </SettingsCard>
  )
}

function TicketList({ status }: { status: 'open' | 'closed' }) {
  const all = useTeamStore((s) => s.tickets)
  const list = all.filter((t) => (status === 'closed' ? t.status === 'closed' : t.status !== 'closed'))
  if (!list.length) return <p className="rounded-xl border border-dashed border-line p-8 text-center text-xs text-muted">No {status} tickets.</p>
  return <ul className="space-y-2">{list.map((t) => <li key={t.id} className="rounded-xl border border-line bg-surface p-3 text-xs"><p className="font-medium">{t.subject}</p><p className="text-muted">{t.category} · {t.severity} · {format(t.at, 'MMM d, h:mm a')}</p></li>)}</ul>
}

export default function SupportTab({ sub }: { sub: string }) {
  return sub === 'open' ? <TicketList status="open" /> : sub === 'closed' ? <TicketList status="closed" /> : <NewTicket />
}
