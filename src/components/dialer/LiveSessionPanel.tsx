import { useEffect } from 'react'
import { Pause, Phone, Play, Square } from 'lucide-react'
import { SimulatedBadge } from '@/components/comms/SimulatedBadge'
import { useSimulatedToast } from '@/components/comms/useSimulatedToast'
import { formatDuration } from '@/lib/format'
import { isComplete } from '@/lib/dialer-engine'
import { leadAddress, leadPhone } from '@/lib/crm'
import { lineById } from '@/mocks/comms/lines'
import { stageById } from '@/mocks/crm/pipelines'
import { useCrmStore } from '@/stores/crm.store'
import { useDialerStore } from '@/stores/dialer.store'
import { cn } from '@/lib/utils'
import type { DialOutcome, LiveLine } from '@/types/comms'

const outcomes: { id: DialOutcome; label: string }[] = [
  { id: 'interested', label: 'Interested' }, { id: 'not_interested', label: 'Not interested' }, { id: 'call_back', label: 'Call back at…' },
  { id: 'wrong_number', label: 'Wrong number' }, { id: 'dnc', label: 'Do not call' }, { id: 'voicemail', label: 'Left voicemail' },
]
const stateText: Record<LiveLine['state'], string> = { idle: 'Idle', ringing: 'Ringing…', answered: 'Answered', voicemail: 'Voicemail', no_answer: 'No answer', dropped: 'Dropped' }
const stateCls: Record<LiveLine['state'], string> = { idle: 'text-muted', ringing: 'text-amber-300', answered: 'text-success', voicemail: 'text-sky-300', no_answer: 'text-muted', dropped: 'text-muted-2' }

export function LiveSessionPanel() {
  const live = useDialerStore((s) => s.live)
  const script = useDialerStore((s) => s.config.script)
  const lineIds = useDialerStore((s) => s.config.lines)
  const { tick, outcome, next, pause, stop, setLiveNotes } = useDialerStore.getState()
  const leads = useCrmStore((s) => s.leads)
  const simulated = useSimulatedToast()
  const running = !!live && live.status === 'running'
  const done = !!live && isComplete(live)

  useEffect(() => {
    if (!running || done) return
    const info = (id: string) => { const l = leads.find((x) => x.id === id); return { name: l?.name ?? 'Unknown', phone: l ? leadPhone(l) : '' } }
    const i = window.setInterval(() => tick(info, lineIds.length ? lineIds : ['line-bot']), 1000)
    return () => window.clearInterval(i)
  }, [running, done, leads, lineIds, tick])

  if (!live) return null
  const current = live.currentSlot != null ? live.lines.find((l) => l.slot === live.currentSlot) : null
  const lead = current?.leadId ? leads.find((l) => l.id === current.leadId) : null

  return (
    <div className="space-y-4">
      <div role="status" className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"><SimulatedBadge />Simulated session. No calls are placed.</div>
      <section aria-label="Session" className="rounded-xl border border-line bg-surface p-4">
        <div className="flex flex-wrap items-center gap-4 text-xs"><span className="font-semibold">{live.listName}</span>
          <span className="text-muted">Dials <b className="text-ink">{live.dials}</b></span><span className="text-muted">Conversations <b className="text-ink">{live.conversations}</b></span>
          <span className="text-muted">Voicemails <b className="text-ink">{live.voicemails}</b></span><span className="text-muted">Talk <b className="text-ink">{formatDuration(live.talkSec)}</b></span>
          <span className="ml-auto flex gap-2">
            <button type="button" onClick={() => pause(running)} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-3 hover:bg-ink/10">{running ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}{running ? 'Pause' : 'Resume'}</button>
            <button type="button" onClick={() => { stop(); simulated('session ended. A History row was saved locally.') }} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-danger px-3 text-white"><Square className="size-3.5" />Stop session</button>
          </span></div>
        <div className={cn('mt-4 grid gap-3', live.lines.length > 1 && 'sm:grid-cols-2 lg:grid-cols-3')}>
          {live.lines.map((l) => (
            <div key={l.slot} className="rounded-lg border border-line bg-paper/50 p-3 text-xs">
              <p className="flex justify-between"><span className="text-muted">Line {l.slot + 1}</span><span className={cn('font-semibold', stateCls[l.state])}>{stateText[l.state]}{l.state === 'ringing' && ` ${l.ringLeft}s`}</span></p>
              <p className="mt-1 truncate font-medium">{l.name || '—'}</p><p className="text-[10px] text-muted">{l.phone} {l.fromLine && `· from ${lineById(l.fromLine).label}`}</p>
            </div>
          ))}
        </div>
        {done && <p className="mt-4 text-center text-xs text-muted">Queue complete. Stop the session to save it to History.</p>}
        {live.phase === 'dialing' && !done && <p className="mt-4 text-center text-xs text-muted">Dialing the next contact…</p>}
      </section>
      {live.phase === 'talking' && current && (
        <section aria-label="Current call" className="rounded-xl border border-success/40 bg-surface p-4">
          <div className="flex flex-wrap items-center gap-3"><Phone className="size-4 text-success" aria-hidden /><h2 className="text-sm font-semibold">{current.name}</h2><span className="text-xs text-muted">{current.phone}</span><span className="ml-auto tabular-nums text-success">{formatDuration(live.callSec)}</span></div>
          {lead && <p className="mt-1 text-[11px] text-muted">{leadAddress(lead) ?? 'No address'} · {stageById(lead.stageId)?.name} · {lead.tags.join(', ') || 'no tags'}{lead.notes[0] && ` · Last note: ${lead.notes[0].text}`}</p>}
          <p className="mt-3 rounded-lg bg-paper/60 p-2.5 text-xs text-muted">{script || 'No call script yet.'}</p>
          <textarea aria-label="Call notes" rows={2} value={live.notes} onChange={(e) => setLiveNotes(e.target.value)} placeholder="Notes" className="mt-3 w-full resize-none rounded-lg border border-line bg-paper p-2 text-xs" />
          <div className="mt-3 flex flex-wrap gap-2">
            {outcomes.map((o) => <button key={o.id} type="button" onClick={() => outcome(o.id)} className="rounded-lg border border-line px-3 py-1.5 text-xs hover:bg-ink/10">{o.label}</button>)}
            <button type="button" onClick={() => { outcome('skipped'); next() }} className="rounded-lg bg-brand-strong px-3 py-1.5 text-xs font-medium text-white">Next</button>
          </div>
        </section>
      )}
      {live.phase === 'between' && (
        <section aria-label="Between calls" className="flex items-center justify-between rounded-xl border border-line bg-surface p-4 text-xs">
          <span aria-live="polite">{live.countdown != null ? `Next call in ${live.countdown}s…` : 'Waiting for you.'}</span>
          <button type="button" onClick={next} className="h-8 rounded-lg bg-brand-strong px-4 font-medium text-white">Next</button>
        </section>
      )}
    </div>
  )
}
