import { addDays, startOfDay } from 'date-fns'
import { DEMO_NOW } from '@/mocks/now'
import { acqReps, dispoReps, tcs } from '@/mocks/management/people'
import { cameInByOptions, channelQuality, channelWeights, channels, vendors, vendorsOf } from '@/mocks/management/channels'
import { activeDispoStages, cancelReasons, coldReasons, coldStages, deadReasons, deadStages } from '@/mocks/management/stages'
import { seedDecemberContracts } from '@/mocks/management/decemberContracts'
import type { ActivityRow, CallReview, Dataset, Deal, Lead, SpendRow } from '@/mocks/management/types'

/** Tiny deterministic PRNG. */
export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const HOUR = 3_600_000
const DAY = 86_400_000
const FIRST = ['Casey', 'Devon', 'Harper', 'Jules', 'Kai', 'Lane', 'Morgan', 'Nico', 'Oakley', 'Parker', 'Quincy', 'Reese', 'Sage', 'Tatum', 'Wren', 'Avery', 'Blake', 'Cameron', 'Drew', 'Emery']
const LAST = ['Alder', 'Birch', 'Calloway', 'Dunmore', 'Everly', 'Fairchild', 'Granger', 'Holloway', 'Ingram', 'Jasper', 'Kestrel', 'Larkin', 'Marlow', 'Nolan', 'Orchard', 'Pemberton', 'Quill', 'Rowan', 'Sterling', 'Thorne']
const STREETS = ['Example', 'Sample', 'Demo', 'Maple Court', 'Riverside', 'Test', 'Placeholder', 'Orchard', 'Cedar', 'Willow']
const SUFFIX = ['St', 'Ave', 'Ln', 'Dr', 'Way']
const PLACES: [string, string][] = [['Springfield', 'TX'], ['Fairview', 'OH'], ['Riverton', 'GA'], ['Lakeside', 'FL'], ['Hillcrest', 'AZ'], ['Brookdale', 'NC'], ['Westport', 'TN'], ['Oakridge', 'CO']]
const NOTES = ['Seller wants a quick close.', 'Needs repairs; roof is old.', 'Inherited property, multiple heirs.', 'Behind on payments.', 'Tenant occupied.', 'Wants cash, no showings.', '']

export function generateDataset(seed = 20261202): Dataset {
  const rng = mulberry32(seed)
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)]
  const between = (a: number, b: number) => a + rng() * (b - a)
  const weighted = <T,>(items: readonly T[], weight: (t: T) => number): T => {
    const total = items.reduce((s, i) => s + weight(i), 0)
    let r = rng() * total
    for (const i of items) {
      r -= weight(i)
      if (r <= 0) return i
    }
    return items[items.length - 1]
  }

  const start = new Date(2026, 0, 1).getTime()
  const now = DEMO_NOW.getTime()
  const days = Math.floor((startOfDay(DEMO_NOW).getTime() - start) / DAY) + 1

  const repWeights: Record<string, number> = { alex: 1.2, jordan: 1.3, priya: 1.1, marcus: 1, elena: 0.9, sam: 0.8, taylor: 0.7 }
  const leads: Lead[] = []
  let n = 0

  for (let d = 0; d < days; d++) {
    const dayStart = addDays(new Date(start), d).getTime()
    const count = Math.floor(rng() * 5)
    for (let k = 0; k < count; k++) {
      n++
      const createdAt = dayStart + Math.floor(between(7, 21) * HOUR)
      if (createdAt > now) continue
      const channel = weighted(channels, (c) => channelWeights[c])
      const vendor = pick(vendorsOf(channel)).name
      const rep = rng() < (createdAt > now - 3 * DAY ? 0.35 : 0.06) ? null : weighted(acqReps, (r) => repWeights[r.id]).id
      const q = channelQuality[channel]
      const excluded = rng() < 0.18
      const cameInBy = channel === 'Cold Call' ? 'Manual' : channel === 'Referral' ? pick(['Call', 'Text', 'Manual']) : weighted(cameInByOptions, (c) => (c === 'Web form' ? 6 : c === 'Call' ? 3 : c === 'Text' ? 2 : 1))
      const rotation = cameInBy === 'Web form' ? (channel === 'Referral' ? 'Referral partners' : 'Team default') : null
      const [city, state] = pick(PLACES)
      const first = pick(FIRST)
      const last = pick(LAST)
      const id = `L-${String(n).padStart(4, '0')}`

      let contactedAt: number | null = null
      let qualifiedAt: number | null = null
      let offerAt: number | null = null
      let sentAt: number | null = null
      let contractAt: number | null = null
      let firstTouchMin: number | null = null
      const advance = (from: number, p: number, minD: number, maxD: number): number | null => {
        if (rng() > Math.min(0.95, p)) return null
        const t = from + Math.floor(between(minD, maxD) * DAY)
        return t > now ? null : t
      }
      if (!excluded && rep) {
        contactedAt = advance(createdAt, 0.88, 0.02, 1.5)
        if (contactedAt) {
          firstTouchMin = Math.max(2, Math.round((contactedAt - createdAt) / 60_000))
          qualifiedAt = advance(contactedAt, 0.5 * q, 0.2, 4)
        }
        if (qualifiedAt) offerAt = advance(qualifiedAt, 0.65 * q, 0.5, 6)
        if (offerAt) sentAt = advance(offerAt, 0.6 * q, 0, 3)
        if (sentAt) contractAt = advance(sentAt, 0.75, 0, 2)
      }

      const askingPrice = Math.round(between(90, 420) / 5) * 1000
      let deal: Deal | null = null
      let stage = 'New Leads'
      let deathReason: string | null = null
      let coldReason: string | null = null

      if (contractAt) {
        const roll = rng()
        const dealType = roll < 0.6 ? null : roll < 0.8 ? 'Wholesale' : roll < 0.9 ? 'Novation' : 'Cash'
        const closeDate = contractAt + Math.floor(between(21, 50) * DAY)
        const cancelled = rng() < 0.1
        const stuck = !cancelled && closeDate <= now && rng() < 0.4
        const closed = !cancelled && !stuck && closeDate <= now
        const escrowAt = contractAt + Math.floor(between(1, 4) * DAY)
        const status = cancelled ? 'cancelled' : stuck ? 'stuck' : closed ? 'closed' : escrowAt <= now ? 'escrow' : 'under-contract'
        deal = {
          leadId: id,
          dispoRepId: pick(dispoReps).id,
          tcId: tcs[0].id,
          stage: status === 'closed' ? 'Closed' : status === 'cancelled' ? 'Cancel' : status === 'stuck' ? pick(['On Hold', 'Clear To Close', 'Pending Price Adjustment', 'Contingent (Loan)']) : status === 'escrow' ? 'In Escrow' : pick(activeDispoStages),
          dealType,
          status,
          contractAt,
          escrowAt: escrowAt <= now ? escrowAt : null,
          closeDate,
          closedAt: closed ? closeDate : null,
          cancelledAt: cancelled ? Math.min(now, contractAt + Math.floor(between(5, 30) * DAY)) : null,
          cancelReason: cancelled ? pick(cancelReasons) : null,
          fee: Math.round(between(8000, 30000) / 500) * 500,
        }
        stage = status === 'closed' ? 'Sold' : status === 'cancelled' ? 'Dead' : 'Under Contract'
      } else if (excluded) {
        stage = 'Dead'
        deathReason = pick(deadReasons)
      } else {
        const last_ = sentAt ?? offerAt ?? qualifiedAt ?? contactedAt ?? createdAt
        const age = (now - last_) / DAY
        if (age > 45 && rng() < 0.85) {
          if (rng() < 0.5) {
            stage = pick(coldStages)
            coldReason = pick(coldReasons)
          } else {
            stage = pick(deadStages)
            deathReason = pick(deadReasons)
          }
        } else if (sentAt || offerAt) stage = rng() < 0.5 ? 'Offers Made' : 'Offer Ready'
        else if (qualifiedAt) stage = 'Due Diligence'
        else if (contactedAt) stage = rng() < 0.5 ? 'Contact Made' : 'Discovery'
        else stage = rng() < 0.08 ? 'On Market: New Leads' : 'New Leads'
      }

      leads.push({
        id, createdAt, name: `${first} ${last}`,
        address: `${100 + Math.floor(rng() * 900)} ${pick(STREETS)} ${pick(SUFFIX)}`,
        city, state, phone: `(555) 010-${String(Math.floor(rng() * 10000)).padStart(4, '0')}`,
        email: `${first}.${last}@example.invalid`.toLowerCase(),
        channel, vendor, team: rep ? (acqReps.find((r) => r.id === rep)?.team ?? 'Team A') : 'Team A',
        repId: rep, cameInBy, rotation, excluded, archived: rng() < 0.05, stage, deathReason, coldReason,
        firstTouchMin, contactedAt, qualifiedAt, offerAt, sentAt, contractAt, askingPrice,
        motivation: 1 + Math.floor(rng() * 10),
        underMao: contractAt && rng() < 0.6 ? Math.round(between(1000, 15000) / 500) * 500 : 0,
        deal,
        inspection: rng() < 0.4 ? null : pick(['Yes', 'No']),
        occupancy: rng() < 0.3 ? null : pick(['Owner', 'Tenant', 'Vacant']),
        condition: rng() < 0.3 ? null : pick(['Good', 'Fair', 'Poor']),
        notes: pick(NOTES),
        campaign: `${vendor} · ${pick(['Always-on', 'Seasonal', 'Retarget'])}`,
      })
    }
  }

  seedDecemberContracts(leads)

  const spend: SpendRow[] = []
  for (let d = 0; d < days; d++) {
    const date = addDays(new Date(start), d).getTime()
    for (const v of vendors) {
      if (!v.spend) continue
      const amount = Math.max(2, Math.round(between(v.spend[0], v.spend[1]) * 0.35))
      const clicks = Math.round(amount / between(1.2, 3))
      spend.push({ date, channel: v.channel, vendor: v.name, spend: amount, impressions: Math.round(clicks * between(25, 45)), clicks, conversions: Math.round(clicks * between(0.03, 0.08)) })
    }
  }

  const activity: ActivityRow[] = []
  for (let d = 0; d < days; d++) {
    const date = addDays(new Date(start), d).getTime()
    const dow = new Date(date).getDay()
    for (const p of [...acqReps, ...dispoReps]) {
      if (dow === 0 || dow === 6 || rng() < 0.12) continue
      const heavy = p.role === 'acq' ? 1 : 0.25
      const dials = Math.round(between(30, 110) * heavy)
      const calls = Math.round(dials * between(0.15, 0.3))
      activity.push({
        repId: p.id, date, dials, calls, inbound: Math.round(between(0, 8) * heavy), talkSec: Math.round(calls * between(90, 260)),
        voicemails: Math.round(dials * between(0.1, 0.25)), texts: Math.round(between(10, 60) * heavy), emails: Math.round(between(2, 20) * heavy),
      })
    }
  }

  const criteriaNames = ['Adherence to script', 'Rapport', 'Digging into the WHY', 'Property conditions / details', 'Anchoring on price', 'Pictures']
  const comments = ['Followed the flow closely.', 'Warm and natural opening.', 'Asked about the motivation twice.', 'Covered roof and HVAC but skipped plumbing.', 'Set the price range early.', 'Asked for photos; seller will send later.']
  const reviews: CallReview[] = []
  const offered = leads.filter((l) => l.offerAt && l.repId).sort((a, b) => b.offerAt! - a.offerAt!)
  for (const rep of ['alex', 'jordan', 'priya']) {
    for (const l of offered.filter((x) => x.repId === rep).slice(0, rep === 'alex' ? 2 : 2)) {
      reviews.push({
        id: `R-${reviews.length + 1}`, repId: rep, leadId: l.id, at: l.contactedAt ?? l.createdAt, durationSec: Math.round(between(300, 1500)),
        kind: 'Discovery call',
        overview: `${l.name} wants to sell ${l.address} within a few weeks. The rep built rapport, confirmed condition and agreed to review an offer. Price expectations were close to the asking price.`,
        criteria: criteriaNames.map((name, i) => ({ name, score: 55 + Math.floor(rng() * 45), comment: comments[i] })),
      })
    }
  }

  return { leads, spend, activity, reviews }
}
