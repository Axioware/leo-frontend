import { useState } from 'react'
import { InfoCallout } from '@/components/admin/InfoCallout'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { RoutingDialog } from '@/components/settings/RoutingDialog'
import { NumberSearch } from '@/components/settings/NumberSearch'
import { useTeamStore } from '@/stores/team.store'
import { useUiStore } from '@/stores/ui.store'
import type { PhoneNumber } from '@/types/admin'

const groups: { id: PhoneNumber['group'] | 'all'; label: string }[] = [{ id: 'all', label: 'All' }, { id: 'vendor', label: 'Vendors' }, { id: 'bot', label: 'Bot' }, { id: 'member', label: 'Team' }, { id: 'parked', label: 'Parked' }]

export function NumbersPanel() {
  const numbers = useTeamStore((s) => s.numbers)
  const setNumbers = useTeamStore((s) => s.setNumbers)
  const toast = useUiStore((s) => s.showToast)
  const [filter, setFilter] = useState<(typeof groups)[number]['id']>('all')
  const [edit, setEdit] = useState<PhoneNumber | null>(null)
  const [rel, setRel] = useState<PhoneNumber | null>(null)
  const shown = numbers.filter((n) => filter === 'all' || n.group === filter)
  return (
    <div className="space-y-4">
      <InfoCallout variant="warning">Every number here is fake. Buying and releasing are simulated; no carrier is contacted.</InfoCallout>
      <NumberSearch onBuy={(num) => { setNumbers([...numbers, { id: `pn${Date.now()}`, number: num, label: 'New line', group: 'parked', vendor: '', ringsFirst: 'Nobody', then: 'Voicemail', ringSeconds: 20, voicemailAfter: 20, records: true, greeting: '' }]); toast(`Simulated: bought ${num}. Nothing was purchased.`) }} />
      <div role="group" aria-label="Filter numbers" className="flex flex-wrap gap-1.5">{groups.map((g) => <button key={g.id} type="button" aria-pressed={filter === g.id} onClick={() => setFilter(g.id)} className={`rounded-full border px-3 py-1 text-xs ${filter === g.id ? 'border-brand bg-brand-soft' : 'border-line text-muted'}`}>{g.label} ({g.id === 'all' ? numbers.length : numbers.filter((n) => n.group === g.id).length})</button>)}</div>
      <SettingsCard title="Your numbers">
        <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-xs"><thead><tr className="text-thead text-left"><th className="p-2">Number</th><th className="p-2">Label</th><th className="p-2">Rings first</th><th className="p-2">Then</th><th className="p-2" /></tr></thead>
          <tbody>{shown.map((n) => <tr key={n.id} className="border-t border-line"><td className="p-2 whitespace-nowrap tabular-nums">{n.number}</td><td className="p-2 whitespace-nowrap">{n.label}</td><td className="p-2 whitespace-nowrap">{n.ringsFirst}</td><td className="p-2 whitespace-nowrap">{n.then}</td><td className="space-x-3 whitespace-nowrap p-2 text-right"><button type="button" onClick={() => setEdit(n)} className="text-brand hover:underline">Edit Routing</button><button type="button" onClick={() => setRel(n)} className="text-danger hover:underline">Release</button></td></tr>)}</tbody></table></div>
      </SettingsCard>
      {edit && <RoutingDialog n={edit} onClose={() => setEdit(null)} onSave={(p) => { setNumbers(numbers.map((x) => (x.id === p.id ? p : x))); setEdit(null) }} />}
      <ConfirmDialog open={!!rel} onOpenChange={(o) => { if (!o) setRel(null) }} title={`Release ${rel?.number}?`} description="Simulated. The number leaves this demo workspace only." confirmLabel="Release number" onConfirm={() => { if (rel) setNumbers(numbers.filter((x) => x.id !== rel.id)); setRel(null) }} />
    </div>
  )
}
