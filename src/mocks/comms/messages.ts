import { DEMO_NOW } from '@/mocks/now'
import { mulberry32 } from '@/mocks/management/generator'
import type { CallOutcome, TimelineEvent } from '@/types/comms'

const H = 3_600_000
const D = 24 * H
const now = DEMO_NOW.getTime()

const DRIP = [
  'Hi {n}, this is {r} with Atlas Homes. Still thinking about selling your property at {a}?',
  'Hi {n}, just checking in. We can close fast and cover closing costs. Want a no-obligation number for {a}?',
  'Hi {n}, we are buying in your area this month. Is {a} still available?',
]
const REP = ['Thanks for getting back to me, {n}! What price were you hoping for?', 'I can run numbers today. Is the property occupied?', 'Does Thursday afternoon work for a quick call?']
const SELLER = ['Yes, still thinking about it.', 'What can you offer?', 'Call me after 5.', 'It needs some work but it is livable.', 'Not sure yet, maybe next month.']

export interface ScriptOpts { threadId: string; first: string; address: string; rep: string; repId: string; seed: number; count: number; unsaved?: boolean }

let n = 0
const id = (t: string) => `ev_${t}_${++n}`

/** Deterministic mixed timeline (drips, rep texts, seller replies, calls, voicemail, email, appointment) across the last 14 days. */
export function buildEvents(o: ScriptOpts): TimelineEvent[] {
  const rng = mulberry32(o.seed)
  const fill = (s: string) => s.replace('{n}', o.first).replace('{r}', o.rep).replace('{a}', o.address)
  const ev: TimelineEvent[] = []
  const base = { threadId: o.threadId }
  if (o.unsaved) {
    ev.push({ ...base, id: id('c'), kind: 'call', at: now - 2 * D, byId: null, direction: 'in', durationSec: 0, outcome: 'missed', hasRecording: false })
    ev.push({ ...base, id: id('v'), kind: 'voicemail', at: now - 2 * D + 60_000, byId: null, durationSec: 41, transcript: 'Hi, I saw your sign about buying houses. Please call me back about my place.' })
    ev.push({ ...base, id: id('t'), kind: 'text', at: now - 20 * H, byId: o.repId, direction: 'out', body: fill('Hi, this is {r} with Atlas Homes returning your call.'), status: 'delivered', auto: false })
    return ev
  }
  for (let i = 0; i < o.count; i++) {
    const at = now - (14 - i * (13 / o.count)) * D + Math.floor(rng() * 5) * H
    const r = rng()
    if (i === 0 || r < 0.3) ev.push({ ...base, id: id('t'), kind: 'text', at, byId: null, direction: 'out', body: fill(DRIP[i % DRIP.length]), status: 'delivered', auto: true })
    else if (r < 0.5) ev.push({ ...base, id: id('t'), kind: 'text', at, byId: o.repId, direction: 'out', body: fill(REP[i % REP.length]), status: 'delivered', auto: false })
    else if (r < 0.75) ev.push({ ...base, id: id('t'), kind: 'text', at, byId: null, direction: 'in', body: SELLER[i % SELLER.length], status: 'delivered', auto: false })
    else {
      const outcomes: CallOutcome[] = ['answered', 'no_answer', 'voicemail_left', 'missed']
      const out = outcomes[i % outcomes.length]
      ev.push({ ...base, id: id('c'), kind: 'call', at, byId: o.repId, direction: out === 'missed' ? 'in' : 'out', durationSec: out === 'answered' ? (i % 2 ? 15 : 134) : out === 'voicemail_left' ? 28 : 0, outcome: out, hasRecording: out === 'answered' })
    }
  }
  if (o.seed % 3 === 0) ev.push({ ...base, id: id('v'), kind: 'voicemail', at: now - 3 * D, byId: null, durationSec: 22, transcript: 'Hi, returning your call. I might be interested. Please try me again tomorrow.' })
  if (o.seed % 4 === 0) ev.push({ ...base, id: id('e'), kind: 'email', at: now - 5 * D, byId: o.repId, direction: 'out', subject: `About ${o.address}`, body: `Hi ${o.first},\n\nThanks for talking with me. Attached is a summary of what we discussed. Let me know if you have questions.\n\n${o.rep}`, from: 'team@atlas-homes.example', to: `${o.first.toLowerCase()}@example.invalid` })
  if (o.seed % 2 === 0) ev.push({ ...base, id: id('a'), kind: 'appointment', at: now - 2 * D, byId: o.repId, when: now + 2 * D + 14 * H })
  return ev.sort((a, b) => a.at - b.at)
}
