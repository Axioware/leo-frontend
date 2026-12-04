import type { Drip, DripAction, DripStep, TimeUnit } from '@/types/admin'

const act = (id: string, text: string): DripAction => ({ id, type: 'sms', text, subject: '', title: '', dueValue: 1, assignee: 'Lead owner', campaignId: '', stageId: '' })
const step = (i: number, v: number, u: TimeUnit, text: string): DripStep => ({ id: `s${i}`, delayValue: v, delayUnit: u, actions: [act(`a${i}`, text)] })
const texts = [
  'Hi {{first_name|there}}, still thinking about selling {{property_address}}? Reply STOP to opt out.', 'Quick check-in, {{first_name|there}}. Can we help with {{property_address}}? Reply STOP to opt out.',
  'We can close on your timeline, no repairs needed. Interested, {{first_name|there}}? Reply STOP to opt out.', 'Hi {{first_name|there}}, any questions about our offer? Reply STOP to opt out.',
  'Just following up on {{property_address}}. A quick yes or no helps. Reply STOP to opt out.', 'Still available to talk, {{first_name|there}}. Reply STOP to opt out.',
  'We are buying in your area this month. Is {{property_address}} still for sale? Reply STOP to opt out.', 'Hi {{first_name|there}}, last note from me for now. Reply STOP to opt out.', 'Thinking of you, {{first_name|there}}. Reach out any time. Reply STOP to opt out.',
]
const steps = (n: number, pattern: [number, TimeUnit][]) => Array.from({ length: n }, (_, i) => step(i + 1, pattern[i % pattern.length][0], pattern[i % pattern.length][1], texts[i % texts.length]))
const base = (id: string, name: string, stageId: string, active: boolean, leadCount: number, st: DripStep[]): Drip => ({
  id, name, stageId, active, stopOnReply: true, useBotOpener: id === 'd1', loopDays: 0, hoursOverride: null, daysOverride: null, sendImmediately: true, textsFrom: 'auto', emailsFrom: 'rep', steps: st, leadCount,
})

export const seedDrips = (): Drip[] => [
  base('d1', 'Step 1 - 7 Days', 'a-new', true, 21, steps(9, [[5, 'minutes'], [4, 'hours'], [1, 'days'], [6, 'hours'], [1, 'days']])),
  base('d2', 'On Market', 'm-new', true, 6, steps(4, [[1, 'hours'], [2, 'days']])),
  base('d3', 'Offer Made - Nurture', 'c-offer', true, 9, steps(5, [[2, 'days'], [3, 'days']])),
  base('d4', 'Not Interested - Nurture', 'x-not-selling', false, 4, steps(3, [[7, 'days']])),
  base('d5', 'Step 2 - 12 Weeks', 'c-nurture', true, 14, steps(6, [[1, 'days'], [1, 'days']])),
  base('d6', 'Step 3 - 12 Months', 'c-unresp', false, 3, steps(4, [[30, 'days']])),
]

/** Deterministic per-campaign stats for the Stats drawer. */
export function dripStats(d: Drip, range: '7d' | '30d' | 'all') {
  const k = range === '7d' ? 1 : range === '30d' ? 2.4 : 4
  const rows = d.steps.map((s, i) => {
    const sent = Math.max(1, Math.round((d.leadCount - i * 0.6) * k))
    const blocked = i === 0 ? 3 : i % 4 === 0 ? 1 : 0
    const replied = i % 3 === 1 ? Math.max(1, Math.round(sent * 0.05)) : 0
    return { label: `Step ${i + 1} · ${s.actions[0]?.type === 'sms' ? (i === 0 && d.useBotOpener ? "Bot's opener" : 'Text') : s.actions[0]?.type ?? ''}`, preview: s.actions[0]?.text ?? '', sent, delivered: sent - blocked, blocked, failed: i === 2 ? 1 : 0, replied, optedOut: i === 5 ? 1 : 0 }
  })
  const t = rows.reduce((a, r) => ({ sent: a.sent + r.sent, delivered: a.delivered + r.delivered, blocked: a.blocked + r.blocked, replied: a.replied + r.replied, optedOut: a.optedOut + r.optedOut }), { sent: 0, delivered: 0, blocked: 0, replied: 0, optedOut: 0 })
  return { rows, totals: { ...t, rate: t.sent ? (t.replied / t.sent) * 100 : 0 }, leads: { active: d.active ? Math.max(0, Math.round(d.leadCount / 3)) : 0, paused: 1, handed: 2, finished: 2, stopped: 2 } }
}
