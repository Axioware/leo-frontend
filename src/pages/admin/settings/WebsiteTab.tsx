import { useState } from 'react'
import { InfoCallout } from '@/components/admin/InfoCallout'
import { SaveBar } from '@/components/admin/SaveBar'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { inputCls } from '@/components/forms/FormField'
import { useSettingsStore } from '@/stores/settings.store'

const steps = ['Choose a look', 'Write your words', 'Add contact details', 'Connect lead delivery', 'Add tracking', 'Pick a domain', 'Preview']
const fields: Record<string, [string, string][]> = {
  look: [['color', 'Brand color']], words: [['headline', 'Headline'], ['about', 'About text']], contact: [['phone', 'Phone'], ['email', 'Email']], leads: [['vendor', 'Vendor'], ['source', 'Source']], 'lead-delivery': [['vendor', 'Deliver leads to vendor']], tracking: [['gtm', 'Tag manager ID'], ['pixel', 'Pixel ID']], domain: [['domain', 'Domain (example.invalid)']],
}

export default function WebsiteTab({ sub }: { sub: string }) {
  const saved = useSettingsStore((s) => s.website)
  const status = useSettingsStore((s) => s.websiteStatus)
  const patch = useSettingsStore((s) => s.patch)
  const [w, setW] = useState(saved)
  if (sub === 'overview') return (
    <>
      <InfoCallout>No website is built or published in the demo.</InfoCallout>
      <SettingsCard title="Your website" right={<span title="Not available in demo"><button type="button" disabled className="h-8 rounded-lg border border-line px-3 text-xs opacity-50">Order website</button></span>}>
        <ol className="space-y-1.5 text-xs">{steps.map((s, i) => <li key={s} className="flex items-center gap-2"><span className={`flex size-5 items-center justify-center rounded-full text-[10px] ${i < status ? 'bg-success text-black' : 'border border-line text-muted'}`}>{i < status ? '✓' : i + 1}</span>{s}</li>)}</ol>
      </SettingsCard>
    </>
  )
  if (sub === 'preview') return <SettingsCard title="Preview"><div className="rounded-xl p-8 text-center text-white" style={{ background: w.color }}><p className="text-2xl font-semibold">{w.headline}</p><p className="mt-2 text-sm opacity-90">{w.about}</p><p className="mt-4 text-xs">{w.phone} · {w.email}</p></div></SettingsCard>
  return (
    <div className="space-y-4"><SettingsCard title={sub[0].toUpperCase() + sub.slice(1).replace('-', ' ')}>{(fields[sub] ?? []).map(([k, label]) => <label key={k} className="block space-y-1 text-xs"><span className="text-eyebrow">{label}</span><input aria-label={label} type={k === 'color' ? 'color' : 'text'} value={w[k] ?? ''} onChange={(e) => setW({ ...w, [k]: e.target.value })} className={k === 'color' ? 'h-9 w-20' : inputCls} /></label>)}</SettingsCard>
      <SaveBar dirty={JSON.stringify(w) !== JSON.stringify(saved)} onSave={() => patch({ website: w, websiteStatus: Math.max(status, 2) })} /></div>
  )
}
