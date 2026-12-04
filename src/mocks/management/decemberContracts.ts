import { DEMO_NOW } from '@/mocks/now'
import { mulberry32 } from '@/mocks/management/generator'
import { dispoReps, tcs } from '@/mocks/management/people'
import { activeDispoStages } from '@/mocks/management/stages'
import type { Lead } from '@/mocks/management/types'

const HOUR = 3_600_000
const DAY = 24 * HOUR

/**
 * Seeds a handful of contracts signed on Dec 1–2 so the month-to-date Leaderboard, My KPIs and Reports
 * all have December numbers. Promotes late-November leads and rebuilds their funnel timestamps; every
 * selector reads the same dataset, so the three views agree by construction.
 */
export function seedDecemberContracts(leads: Lead[]): void {
  const rng = mulberry32(20261201)
  const now = DEMO_NOW.getTime()
  const dec1 = new Date(2026, 11, 1, 9, 0).getTime()
  const used = new Set<string>()
  const pool = leads
    .filter((l) => l.repId && !l.excluded && !l.contractAt && l.createdAt >= now - 30 * DAY && l.createdAt <= dec1 - 12 * HOUR)
    .sort((a, b) => a.createdAt - b.createdAt)
  const picks: Lead[] = []
  for (const l of pool) {
    if (picks.length >= 7) break
    if (used.has(l.repId as string) && picks.length < 5) continue
    used.add(l.repId as string)
    picks.push(l)
  }
  picks.forEach((l, i) => {
    const contractAt = Math.min(now - HOUR, dec1 + i * 5 * HOUR)
    const contactedAt = l.createdAt + 30 * 60_000
    const span = contractAt - contactedAt
    l.contactedAt = contactedAt
    l.firstTouchMin = 30
    l.qualifiedAt = contactedAt + span * 0.3
    l.offerAt = contactedAt + span * 0.55
    l.sentAt = contactedAt + span * 0.8
    l.contractAt = contractAt
    l.deathReason = null
    l.coldReason = null
    l.stage = 'Under Contract'
    l.underMao = i % 2 ? 0 : 2000 + i * 500
    const escrow = i < 3
    l.deal = {
      leadId: l.id, dispoRepId: dispoReps[i % dispoReps.length].id, tcId: tcs[0].id,
      stage: escrow ? 'In Escrow' : activeDispoStages[i % activeDispoStages.length], dealType: i % 3 === 0 ? 'Wholesale' : null,
      status: escrow ? 'escrow' : 'under-contract', contractAt, escrowAt: escrow ? Math.min(now, contractAt + 3 * HOUR) : null,
      closeDate: contractAt + (24 + Math.floor(rng() * 20)) * DAY, closedAt: null, cancelledAt: null, cancelReason: null,
      fee: 9000 + Math.floor(rng() * 14) * 1000,
    }
  })
}
