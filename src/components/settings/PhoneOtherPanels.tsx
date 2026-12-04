import { useState } from 'react'
import { InfoCallout } from '@/components/admin/InfoCallout'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { SimulatedActionButton } from '@/components/admin/SimulatedActionButton'
import { SaveBar } from '@/components/admin/SaveBar'
import { Switch } from '@/components/admin/ToggleRow'
import { useSettingsStore } from '@/stores/settings.store'
import { useTeamStore } from '@/stores/team.store'

export function SellersSee() {
  const name = useSettingsStore((s) => s.nameInTexts)
  return <SettingsCard title="What sellers see" description="The caller name and text signature sellers get."><p className="rounded-xl bg-ink/5 p-3 text-xs">Caller ID: <b>{name}</b> · (949) 555-0143</p></SettingsCard>
}

export function CallsAtOnce() {
  const [n, setN] = useState(3)
  const [saved, setSaved] = useState(3)
  return <div className="space-y-4"><SettingsCard title="Calls at once" description="How many leads the power dialer rings together."><input type="range" min={1} max={5} aria-label="Calls at once" value={n} onChange={(e) => setN(Number(e.target.value))} /><span className="ml-3 tabular-nums text-lg">{n}</span></SettingsCard><SaveBar dirty={n !== saved} onSave={() => setSaved(n)} /></div>
}

export function CallFlows() {
  return <SettingsCard title="Call flows" description="Chain greetings, menus and ring groups. BETA — read-only preview."><ol className="list-decimal space-y-1 pl-5 text-xs"><li>Play greeting</li><li>Ring Acquisitions rotation (20s)</li><li>No answer → voicemail</li></ol></SettingsCard>
}

export function Trust() {
  const a2p = useTeamStore((s) => s.a2p)
  const set = useTeamStore((s) => s.set)
  return (
    <div className="space-y-4"><InfoCallout variant="warning">Registration is simulated. Nothing is submitted to any carrier or registry.</InfoCallout>
      <SettingsCard title="Trust Center and A2P" description={a2p === 'submitted' ? 'Status: Submitted (simulated).' : 'Status: Not started.'}>
        <SimulatedActionButton primary disabled={a2p === 'submitted'} message="registration marked as submitted. Nothing was sent." onDone={() => set({ a2p: 'submitted' })}>Submit registration</SimulatedActionButton></SettingsCard></div>
  )
}

export function Voicemail() {
  const [g, setG] = useState('Thanks for calling Atlas Homes. Leave a message and we will call you back.')
  const [saved, setSaved] = useState(g)
  return <div className="space-y-4"><SettingsCard title="Voicemail greeting"><textarea aria-label="Voicemail greeting" rows={3} value={g} onChange={(e) => setG(e.target.value)} className="w-full rounded-lg border border-line bg-paper p-2.5 text-xs" /><label className="flex items-center gap-2 text-xs"><Switch checked label="Email voicemail transcripts" onChange={() => undefined} />Email me voicemail transcripts</label></SettingsCard><SaveBar dirty={g !== saved} onSave={() => setSaved(g)} /></div>
}

export function Blocked() {
  const blocked = useTeamStore((s) => s.blocked)
  const set = useTeamStore((s) => s.set)
  const [v, setV] = useState('')
  return <SettingsCard title="Blocked numbers" description="Calls and texts from these numbers are ignored.">
    <ul className="space-y-1 text-xs">{blocked.map((b) => <li key={b} className="flex justify-between rounded-md bg-paper px-3 py-1.5"><span className="whitespace-nowrap tabular-nums">{b}</span><button type="button" onClick={() => set({ blocked: blocked.filter((x) => x !== b) })} className="text-danger hover:underline">Unblock</button></li>)}</ul>
    <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (v.trim()) { set({ blocked: [...blocked, v.trim()] }); setV('') } }}><input aria-label="Block a number" value={v} onChange={(e) => setV(e.target.value)} placeholder="(555) 010-0000" className="h-8 flex-1 rounded-md border border-line bg-paper px-2 text-xs" /><button type="submit" className="h-8 rounded-md border border-line px-3 text-xs">Block</button></form></SettingsCard>
}
