import { useState } from 'react'
import { Delete, MessageSquare, Phone, Play, Pause } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { CallRecentRow } from '@/components/comms/CallRecentRow'
import { DialPad } from '@/components/comms/DialPad'
import { Waveform } from '@/components/comms/Waveform'
import { SegmentedControl } from '@/components/ui-shared/SegmentedControl'
import { formatDuration } from '@/lib/format'
import { ageOf } from '@/lib/inbox'
import { digitsOnly, formatPhoneInput } from '@/lib/phone'
import { leadAddress, leadPhone } from '@/lib/crm'
import { CURRENT_COMMS_USER } from '@/mocks/comms/lines'
import { useCommsStore } from '@/stores/comms.store'
import { useCrmStore } from '@/stores/crm.store'
import { cn } from '@/lib/utils'

export function KeypadPanel({ onClose }: { onClose: () => void }) {
  const number = useCommsStore((s) => s.softphone.number)
  const { setSoftphone, startCall } = useCommsStore.getState()
  const navigate = useNavigate()
  const press = (c: string) => setSoftphone({ number: formatPhoneInput(number + c) })
  const canAct = digitsOnly(number).length >= 3
  return (
    <div className="space-y-3 p-3">
      <input aria-label="Phone number" inputMode="tel" value={number} onChange={(e) => setSoftphone({ number: formatPhoneInput(e.target.value) })} placeholder="(555) 123-4567" className="h-12 w-full rounded-xl border border-line bg-paper px-3 text-center text-xl tabular-nums outline-none focus-visible:border-brand" />
      <DialPad onPress={press} />
      <div className="flex gap-2">
        <button type="button" aria-label="Backspace" onClick={() => setSoftphone({ number: formatPhoneInput(number.slice(0, -1)) })} className="flex h-11 w-11 items-center justify-center rounded-xl border border-line hover:bg-ink/10"><Delete className="size-4" aria-hidden /></button>
        <button type="button" disabled={!canAct} onClick={() => { navigate(`/inbox?new=${encodeURIComponent(number)}`); onClose() }} className="flex h-11 items-center gap-1.5 rounded-xl border border-line px-4 text-xs font-medium hover:bg-ink/10 disabled:opacity-40"><MessageSquare className="size-4" aria-hidden />SMS</button>
        <button type="button" disabled={!canAct} onClick={() => startCall({ name: null, phone: number, lineId: 'line-blake', threadId: null, leadId: null, byDialer: false })} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-success text-sm font-semibold text-white disabled:opacity-40"><Phone className="size-4" aria-hidden />Call</button>
      </div>
    </div>
  )
}

export function RecentsPanel() {
  const calls = useCommsStore((s) => s.calls)
  const scope = useCommsStore((s) => s.softphone.recentsScope)
  const { setSoftphone, startCall } = useCommsStore.getState()
  const shown = calls.filter((c) => scope === 'team' || c.byId === CURRENT_COMMS_USER)
  return (
    <div className="flex h-[400px] flex-col">
      <div className="p-3 pb-2"><SegmentedControl<'mine' | 'team'> label="Recents scope" value={scope} onChange={(v) => setSoftphone({ recentsScope: v })} options={[{ value: 'mine', label: 'Mine' }, { value: 'team', label: 'Team' }]} /></div>
      <ul className="min-h-0 flex-1 overflow-y-auto">{shown.length === 0 && <li className="p-6 text-center text-xs text-muted">No recent calls.</li>}
        {shown.map((c) => <CallRecentRow key={c.id} call={c} variant="compact" onCall={() => startCall({ name: c.name, phone: c.phone, lineId: 'line-blake', threadId: c.threadId, leadId: c.leadId, byDialer: false })} />)}</ul>
    </div>
  )
}

export function ContactsPanel({ onClose }: { onClose: () => void }) {
  const leads = useCrmStore((s) => s.leads)
  const { startCall } = useCommsStore.getState()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const term = q.trim().toLowerCase()
  const results = term.length < 2 ? [] : leads.filter((l) => `${l.name} ${leadPhone(l)} ${leadAddress(l) ?? ''}`.toLowerCase().includes(term)).slice(0, 8)
  return (
    <div className="flex h-[400px] flex-col p-3">
      <input aria-label="Search seller contacts" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, address…" className="h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs outline-none focus-visible:border-brand" />
      {term.length < 2 && <p className="p-6 text-center text-xs text-muted">Type a couple letters to search your leads.</p>}
      {term.length >= 2 && results.length === 0 && <p className="p-6 text-center text-xs text-muted">No matches.</p>}
      <ul className="mt-2 min-h-0 flex-1 overflow-y-auto">{results.map((l) => (
        <li key={l.id} className="flex items-center gap-2 border-b border-line py-2">
          <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">{l.name}</span><span className="block truncate text-[10px] text-muted">{leadPhone(l)} · {leadAddress(l) ?? 'No address'}</span></span>
          <button type="button" aria-label={`Text ${l.name} (simulated)`} onClick={() => { navigate(`/inbox?new=${encodeURIComponent(leadPhone(l))}`); onClose() }} className="flex size-8 items-center justify-center rounded-full border border-line"><MessageSquare className="size-3.5" aria-hidden /></button>
          <button type="button" aria-label={`Call ${l.name} (simulated)`} onClick={() => startCall({ name: l.name, phone: leadPhone(l), lineId: 'line-blake', threadId: null, leadId: l.id, byDialer: false })} className="flex size-8 items-center justify-center rounded-full bg-success text-white"><Phone className="size-3.5" aria-hidden /></button>
        </li>))}</ul>
    </div>
  )
}

/** [INFERRED] Voicemail tab: list with unread dot, transcript and a visual play button. */
export function VoicemailPanel() {
  const vms = useCommsStore((s) => s.voicemails)
  const { markVoicemailRead } = useCommsStore.getState()
  const [playing, setPlaying] = useState<string | null>(null)
  return (
    <ul className="h-[400px] overflow-y-auto">{vms.map((v) => (
      <li key={v.id} className="border-b border-line px-3 py-2.5">
        <div className="flex items-center gap-2">
          {v.unread && <span className="size-2 rounded-full bg-brand" aria-label="Unread" />}
          <span className={cn('flex-1 truncate text-xs', v.unread ? 'font-bold' : 'font-semibold')}>{v.name ?? `Caller ${v.phone}`}</span><span className="text-[10px] text-muted">{formatDuration(v.durationSec)} · {ageOf(v.at)}</span>
          <button type="button" aria-label={playing === v.id ? 'Pause voicemail' : 'Play voicemail'} onClick={() => { setPlaying(playing === v.id ? null : v.id); markVoicemailRead(v.id) }} className="flex size-7 items-center justify-center rounded-full bg-brand-strong text-white">{playing === v.id ? <Pause className="size-3" /> : <Play className="size-3" />}</button>
        </div>
        {playing === v.id && <Waveform playing className="mt-1" />}
        <p className="mt-1 line-clamp-2 text-[11px] text-muted">{v.transcript}</p>
      </li>
    ))}</ul>
  )
}
