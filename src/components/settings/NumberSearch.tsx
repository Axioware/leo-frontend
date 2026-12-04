import { useState } from 'react'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { stateList } from '@/mocks/admin'

/** Deterministic fake results: 555-01xx numbers only. */
const results = (area: string) => Array.from({ length: 4 }, (_, i) => `(${area}) 555-01${60 + i * 7}`)

export function NumberSearch({ onBuy }: { onBuy: (n: string) => void }) {
  const [area, setArea] = useState('')
  const [st, setSt] = useState('CA')
  const [list, setList] = useState<string[]>([])
  return (
    <SettingsCard title="Add a number" description="Search is fake. Results are placeholder numbers.">
      <form className="flex flex-wrap items-end gap-2 text-xs" onSubmit={(e) => { e.preventDefault(); setList(/^\d{3}$/.test(area) ? results(area) : []) }}>
        <label className="space-y-1"><span className="text-eyebrow">Area code</span><input aria-label="Area code" inputMode="numeric" maxLength={3} value={area} onChange={(e) => setArea(e.target.value.replace(/\D/g, ''))} className="h-9 w-24 rounded-lg border border-line bg-paper px-2.5" /></label>
        <label className="space-y-1"><span className="text-eyebrow">State</span><select aria-label="State" value={st} onChange={(e) => setSt(e.target.value)} className="h-9 rounded-lg border border-line bg-paper px-2">{stateList.map((s) => <option key={s}>{s}</option>)}</select></label>
        <button type="submit" disabled={area.length !== 3} className="h-9 rounded-lg border border-line px-3 disabled:opacity-40">Search</button></form>
      {list.length > 0 && <ul className="space-y-1 text-xs">{list.map((n) => <li key={n} className="flex items-center justify-between rounded-md bg-paper px-3 py-1.5"><span className="tabular-nums">{n} · {st}</span><button type="button" onClick={() => onBuy(n)} className="text-brand hover:underline">Buy (simulated)</button></li>)}</ul>}
    </SettingsCard>
  )
}
