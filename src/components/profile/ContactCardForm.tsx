import { useState } from 'react'
import { SaveBar } from '@/components/admin/SaveBar'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { Switch } from '@/components/admin/ToggleRow'
import { inputCls } from '@/components/forms/FormField'
import { useProfileStore } from '@/stores/profile.store'

export function ContactCardForm() {
  const saved = useProfileStore((s) => s.card)
  const patch = useProfileStore((s) => s.patch)
  const [c, setC] = useState(saved)
  const f = (k: 'cardName' | 'title' | 'company' | 'department', label: string) => <label className="block space-y-1 text-xs"><span className="text-eyebrow">{label}</span><input aria-label={label} value={c[k]} onChange={(e) => setC({ ...c, [k]: e.target.value })} className={inputCls} /></label>
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <SettingsCard title="Contact card" description="What sellers can save to their phone.">{f('cardName', 'Card name')}{f('title', 'Title')}{f('company', 'Company')}{f('department', 'Department')}
          <label className="block space-y-1 text-xs"><span className="text-eyebrow">Phones (one per line)</span><textarea aria-label="Phones" rows={2} value={c.phones.join('\n')} onChange={(e) => setC({ ...c, phones: e.target.value.split('\n') })} className="w-full rounded-lg border border-line bg-paper p-2" /></label>
          <label className="block space-y-1 text-xs"><span className="text-eyebrow">Emails (one per line)</span><textarea aria-label="Emails" rows={2} value={c.emails.join('\n')} onChange={(e) => setC({ ...c, emails: e.target.value.split('\n') })} className="w-full rounded-lg border border-line bg-paper p-2" /></label>
          <label className="flex items-center gap-2 text-xs"><Switch checked={c.includeLogin} onChange={(includeLogin) => setC({ ...c, includeLogin })} label="Include login email" />Include my login email</label></SettingsCard>
        <SettingsCard title="What a seller saves"><div className="rounded-xl bg-ink/5 p-4 text-xs"><p className="text-base font-semibold">{c.cardName || '—'}</p><p className="text-muted">{c.title} · {c.company}</p><p className="text-muted">{c.department}</p>{c.phones.filter(Boolean).map((p) => <p key={p} className="mt-1 tabular-nums">{p}</p>)}{c.emails.filter(Boolean).map((p) => <p key={p}>{p}</p>)}</div></SettingsCard>
      </div>
      <SaveBar dirty={JSON.stringify(c) !== JSON.stringify(saved)} onSave={() => patch({ card: { ...c, phones: c.phones.filter(Boolean), emails: c.emails.filter(Boolean) } })} />
    </div>
  )
}
