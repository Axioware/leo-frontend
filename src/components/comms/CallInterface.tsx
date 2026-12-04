import { useEffect, useState } from 'react'
import { Grid3x3, MicOff, Pause, PhoneForwarded, PhoneOff, UserPlus } from 'lucide-react'
import { PhoneNumber } from '@/components/comms/PhoneNumber'
import { useSimulatedToast } from '@/components/comms/useSimulatedToast'
import { formatDuration } from '@/lib/format'
import { lineById } from '@/mocks/comms/lines'
import { useCommsStore } from '@/stores/comms.store'
import { cn } from '@/lib/utils'
import type { ActiveCall } from '@/types/comms'

type Status = 'dialing' | 'ringing' | 'connected'

function CallPanel({ call }: { call: ActiveCall }) {
  const endCall = useCommsStore((s) => s.endCall)
  const simulated = useSimulatedToast()
  const [status, setStatus] = useState<Status>('dialing')
  const [seconds, setSeconds] = useState(0)
  const [flags, setFlags] = useState({ mute: false, hold: false, keypad: false })
  const [notes, setNotes] = useState('')

  useEffect(() => {
    const t = window.setTimeout(() => setStatus((s) => (s === 'dialing' ? 'ringing' : s)), 1000)
    return () => window.clearTimeout(t)
  }, [])
  useEffect(() => {
    if (status !== 'ringing') return
    const t = window.setTimeout(() => setStatus('connected'), 2000)
    return () => window.clearTimeout(t)
  }, [status])
  useEffect(() => {
    if (status !== 'connected' || flags.hold) return
    const i = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(i)
  }, [status, flags.hold])

  const toggle = (k: keyof typeof flags) => setFlags((f) => ({ ...f, [k]: !f[k] }))
  const stub = (label: string) => simulated(`${label} is a local toggle. No audio.`)
  const ctl = (active: boolean) => cn('flex size-10 items-center justify-center rounded-full border border-line', active ? 'bg-brand-strong text-white' : 'bg-surface hover:bg-ink/10')
  return (
    <div role="dialog" aria-label="Simulated call" className="fixed right-4 bottom-4 z-[65] w-[320px] max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-surface p-4 shadow-2xl">
      <p className="text-center text-[10px] text-amber-300">Simulated call. No audio, nothing is dialed.</p>
      <div className="mt-2 text-center">
        <p className="text-base font-semibold">{call.name ?? 'Unknown caller'}</p>
        <p className="text-xs text-muted"><PhoneNumber value={call.phone} /> · via {lineById(call.lineId).label}</p>
        <p className="mt-1 text-sm tabular-nums text-success" aria-live="polite">{status === 'dialing' ? 'Dialing…' : status === 'ringing' ? 'Ringing…' : `Connected ${formatDuration(seconds).padStart(4, '0')}`}{flags.hold && ' · On hold'}</p>
      </div>
      <div className="mt-3 flex justify-center gap-2">
        <button type="button" aria-label="Mute" aria-pressed={flags.mute} onClick={() => { toggle('mute'); stub('Mute') }} className={ctl(flags.mute)}><MicOff className="size-4" /></button>
        <button type="button" aria-label="Keypad" aria-pressed={flags.keypad} onClick={() => toggle('keypad')} className={ctl(flags.keypad)}><Grid3x3 className="size-4" /></button>
        <button type="button" aria-label="Hold" aria-pressed={flags.hold} onClick={() => toggle('hold')} className={ctl(flags.hold)}><Pause className="size-4" /></button>
        <button type="button" aria-label="Transfer (simulated)" onClick={() => stub('Transfer')} className={ctl(false)}><PhoneForwarded className="size-4" /></button>
        {/* [INFERRED] add-call control */}
        <button type="button" aria-label="Add call (simulated)" onClick={() => stub('Add call')} className={ctl(false)}><UserPlus className="size-4" /></button>
      </div>
      <textarea aria-label="Call notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Notes" className="mt-3 w-full resize-none rounded-lg border border-line bg-paper p-2 text-xs" />
      <button type="button" onClick={() => endCall(seconds, seconds > 0 ? 'answered' : 'no_answer', notes)} className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-danger text-sm font-semibold text-white"><PhoneOff className="size-4" aria-hidden />Hang up</button>
    </div>
  )
}

/** Mounted once at shell level. Never touches the microphone; the timer is a local counter. */
export function CallInterface() {
  const call = useCommsStore((s) => s.activeCall)
  return call ? <CallPanel key={call.id} call={call} /> : null
}
