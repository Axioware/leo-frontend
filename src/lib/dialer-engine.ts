import { mulberry32 } from '@/mocks/management/generator'
import type { DialOutcome, DialerConfig, LiveLine, LiveSession } from '@/types/comms'

export interface LeadInfo { name: string; phone: string }

const idleLine = (slot: number): LiveLine => ({ slot, leadId: null, name: '', phone: '', fromLine: '', state: 'idle', ringLeft: 0 })

export function startLive(queue: string[], cfg: DialerConfig, listName: string, startedAt: number): LiveSession {
  return {
    id: `live_${startedAt}`, startedAt, status: 'running', phase: 'dialing', queue, cursor: 0, lines: Array.from({ length: cfg.linesAtOnce }, (_, i) => idleLine(i)),
    currentSlot: null, talkSec: 0, callSec: 0, dials: 0, conversations: 0, voicemails: 0, outcomes: {}, countdown: null, notes: '', seed: startedAt % 100000,
    linesAtOnce: cfg.linesAtOnce, listName, afterCall: cfg.afterCall,
  }
}

export const isComplete = (s: LiveSession) => s.phase === 'dialing' && s.cursor >= s.queue.length && s.lines.every((l) => l.state === 'idle')
const bump = (o: LiveSession['outcomes'], k: DialOutcome) => ({ ...o, [k]: (o[k] ?? 0) + 1 })

/** Advances the simulated session by one second. Pure; the PRNG is seeded from the session seed and dial count. */
export function tickLive(s: LiveSession, info: (id: string) => LeadInfo, lineIds: string[]): LiveSession {
  if (s.status !== 'running') return s
  let st: LiveSession = { ...s, lines: s.lines.map((l) => ({ ...l })) }
  if (st.phase === 'talking') return { ...st, callSec: st.callSec + 1, talkSec: st.talkSec + 1 }
  if (st.phase === 'between') {
    if (st.afterCall === 'auto10' && st.countdown != null) {
      const c = st.countdown - 1
      return c <= 0 ? { ...st, phase: 'dialing', countdown: null, lines: st.lines.map((l) => idleLine(l.slot)) } : { ...st, countdown: c }
    }
    return st
  }
  // dialing: free finished lines, resolve ringing ones, refill idle ones
  st.lines = st.lines.map((l) => (['voicemail', 'no_answer', 'dropped'].includes(l.state) ? idleLine(l.slot) : l))
  for (const l of st.lines) {
    if (l.state !== 'ringing') continue
    l.ringLeft -= 1
    if (l.ringLeft > 0) continue
    const roll = mulberry32(st.seed + st.dials * 7 + l.slot * 13)()
    if (roll < 0.28 && st.currentSlot == null && st.phase === 'dialing') {
      l.state = 'answered'
      st = { ...st, currentSlot: l.slot, phase: 'talking', conversations: st.conversations + 1, callSec: 0 }
    } else if (roll < 0.55) {
      l.state = 'voicemail'
      st = { ...st, voicemails: st.voicemails + 1, outcomes: bump(st.outcomes, 'voicemail') }
    } else {
      l.state = 'no_answer'
      st = { ...st, outcomes: bump(st.outcomes, 'no_answer') }
    }
  }
  if (st.phase === 'talking') {
    st.lines = st.lines.map((l) => (l.slot !== st.currentSlot && l.state === 'ringing' ? { ...l, state: 'dropped' as const } : l))
    return st
  }
  for (const l of st.lines) {
    if (l.state !== 'idle' || st.cursor >= st.queue.length) continue
    const id = st.queue[st.cursor]
    const i = info(id)
    l.leadId = id; l.name = i.name; l.phone = i.phone; l.state = 'ringing'; l.fromLine = lineIds[(st.cursor) % Math.max(1, lineIds.length)] ?? ''
    l.ringLeft = 2 + (mulberry32(st.seed + st.cursor)() * 4 | 0)
    st = { ...st, cursor: st.cursor + 1, dials: st.dials + 1 }
  }
  return st
}

export function applyOutcome(s: LiveSession, outcome: DialOutcome): LiveSession {
  if (s.phase !== 'talking') return s
  return {
    ...s, phase: 'between', outcomes: bump(s.outcomes, outcome), currentSlot: null, callSec: 0, notes: '',
    countdown: s.afterCall === 'auto10' ? 10 : null, lines: s.lines.map((l) => ({ ...l, state: l.state === 'answered' ? 'dropped' : l.state })),
  }
}
export const nextDial = (s: LiveSession): LiveSession => ({ ...s, phase: 'dialing', countdown: null, lines: s.lines.map((l) => ({ ...l, state: 'idle' as const, leadId: null })) })
