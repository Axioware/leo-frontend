import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SaveBar } from '@/components/admin/SaveBar'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { inputCls } from '@/components/forms/FormField'
import { useSettingsStore } from '@/stores/settings.store'

export function NameInTexts() {
  const saved = useSettingsStore((s) => s.nameInTexts)
  const patch = useSettingsStore((s) => s.patch)
  const [v, setV] = useState(saved)
  return (<div className="space-y-4"><SettingsCard title="Name in texts" description="What texts call you."><input aria-label="Name in texts" value={v} onChange={(e) => setV(e.target.value)} className={inputCls} maxLength={30} /><p className="rounded-xl bg-ink/5 p-3 text-xs">Preview: “Hi Jamie, this is Alex with <b>{v || '…'}</b>. Reply STOP to opt out.”</p></SettingsCard><SaveBar dirty={v !== saved} onSave={() => patch({ nameInTexts: v })} /></div>)
}

export function LogoSection() {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  return (
    <SettingsCard title="Logo" description="Shown on the leaderboard and contracts. The image stays in this browser.">
      <div className="flex items-center gap-4"><span className="flex size-20 items-center justify-center overflow-hidden rounded-xl border border-line bg-paper text-xs text-muted">{url ? <img src={url} alt="Logo preview" className="size-full object-contain" /> : 'No logo'}</span>
        <label className="cursor-pointer rounded-lg border border-line px-3 py-2 text-xs hover:bg-ink/10">Choose an image<input type="file" accept="image/*" hidden aria-label="Choose a logo" onChange={(e) => { const f = e.target.files?.[0]; if (f) setUrl(URL.createObjectURL(f)) }} /></label></div>
    </SettingsCard>
  )
}

export function LinksSection() {
  const saved = useSettingsStore((s) => s.links)
  const patch = useSettingsStore((s) => s.patch)
  const [v, setV] = useState(saved)
  const bad = (x: string) => x !== '' && !x.startsWith('https://')
  return (
    <div className="space-y-4"><SettingsCard title="BBB & Google links" description="Sent when a seller asks about your reputation.">
      {(['bbb', 'google'] as const).map((k) => <label key={k} className="block space-y-1"><span className="text-eyebrow">{k === 'bbb' ? 'BBB link' : 'Google reviews link'}</span><input aria-label={k} placeholder="https://" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} className={inputCls} />{bad(v[k]) && <span role="alert" className="text-[10.5px] text-danger">Must start with https://</span>}</label>)}
    </SettingsCard><SaveBar dirty={JSON.stringify(v) !== JSON.stringify(saved)} disabled={bad(v.bbb) || bad(v.google)} onSave={() => patch({ links: v })} /></div>
  )
}

export function WizardSection() {
  const navigate = useNavigate()
  return <SettingsCard title="Setup wizard" description="Run setup again from the top."><button type="button" onClick={() => navigate('/setup')} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">Open Setup</button></SettingsCard>
}
