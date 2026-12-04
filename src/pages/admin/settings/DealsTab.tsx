import { SaveBar } from '@/components/admin/SaveBar'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { InfoCallout } from '@/components/admin/InfoCallout'
import { inputCls } from '@/components/forms/FormField'
import { ListEditor } from '@/components/settings/ListEditor'
import { useState } from 'react'
import { useSettingsStore } from '@/stores/settings.store'

const listFor: Record<string, string[]> = { 'deal-types': ['Deal types'], 'dead-reasons': ['Dead reasons', 'Cold reasons'], files: ['Files'], 'deal-pages': ['Deal pages'] }

function Calculator() {
  const saved = useSettingsStore((s) => s.calc)
  const patch = useSettingsStore((s) => s.patch)
  const [c, setC] = useState(saved)
  const f = (k: keyof typeof c, label: string) => <label className="space-y-1 text-xs"><span className="text-eyebrow">{label}</span><input type="number" aria-label={label} value={c[k]} onChange={(e) => setC({ ...c, [k]: Number(e.target.value) })} className={inputCls} /></label>
  return <div className="space-y-4"><SettingsCard title="Offer calculator" description="Defaults used when you open the calculator on a lead."><div className="grid gap-3 sm:grid-cols-3">{f('arvPct', '% of ARV')}{f('repairBuffer', 'Repair buffer %')}{f('fee', 'Assignment fee ($)')}</div></SettingsCard><SaveBar dirty={JSON.stringify(c) !== JSON.stringify(saved)} onSave={() => patch({ calc: c })} /></div>
}

function TcChecklists() {
  const lists = useSettingsStore((s) => s.dealLists)
  const patch = useSettingsStore((s) => s.patch)
  const items = lists['TC checklist'] ?? ['Open escrow', 'Order title', 'Schedule inspection', 'Confirm closing date']
  return <ListEditor title="TC checklist" description="Steps every transaction coordinator follows." items={items} onChange={(v) => patch({ dealLists: { ...lists, 'TC checklist': v } })} />
}

function Contracts() {
  const saved = useSettingsStore((s) => s.contracts)
  const patch = useSettingsStore((s) => s.patch)
  const [c, setC] = useState(saved)
  const f = (k: keyof typeof c, label: string) => <label className="space-y-1 text-xs"><span className="text-eyebrow">{label}</span><input aria-label={label} value={c[k]} onChange={(e) => setC({ ...c, [k]: e.target.value })} className={inputCls} /></label>
  return <div className="space-y-4"><InfoCallout>Contracts are signed inside Atlas in the demo. No outside e-signature service is connected.</InfoCallout><SettingsCard title="Contracts"><div className="grid gap-3 sm:grid-cols-2">{f('legalName', 'Legal entity name')}{f('buyerName', 'Buyer name on contracts')}{f('signer', 'Default signer')}<label className="space-y-1 text-xs"><span className="text-eyebrow">Signed via</span><select aria-label="Signed via" value={c.via} onChange={(e) => setC({ ...c, via: e.target.value })} className={inputCls}><option>Atlas e-sign (built in)</option><option>Print and sign by hand</option></select></label></div></SettingsCard><SaveBar dirty={JSON.stringify(c) !== JSON.stringify(saved)} onSave={() => patch({ contracts: c })} /></div>
}

export default function DealsTab({ sub }: { sub: string }) {
  const lists = useSettingsStore((s) => s.dealLists)
  const patch = useSettingsStore((s) => s.patch)
  if (sub === 'offer-calculator') return <Calculator />
  if (sub === 'tc-checklists') return <TcChecklists />
  if (sub === 'contracts') return <Contracts />
  return <>{(listFor[sub] ?? listFor['deal-types']).map((k) => <ListEditor key={k} title={k} items={lists[k] ?? []} onChange={(v) => patch({ dealLists: { ...lists, [k]: v } })} />)}</>
}
