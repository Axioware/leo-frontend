import { DEMO_NOW } from '@/mocks/now'
import { mulberry32 } from '@/mocks/management/generator'
import { acqReps, dispoReps } from '@/mocks/management/people'
import { channelOfVendor, vendors } from '@/mocks/management/channels'
import { buyers } from '@/mocks/crm/buyers'
import { dealTypes, leadTagOptions, listingTagOptions, stageById } from '@/mocks/crm/pipelines'
import { tcItems } from '@/mocks/crm/templates'
import type { Lead, TimelineItem } from '@/types/crm'

const H = 3_600_000
const D = 24 * H
const FIRST = ['Jamie', 'Taylor', 'Morgan', 'Casey', 'Riley', 'Jordan', 'Avery', 'Quinn', 'Rowan', 'Skyler', 'Devon', 'Harper', 'Emerson', 'Reese', 'Sage', 'Logan', 'Parker', 'Cameron']
const LAST = ['Rivera', 'Bennett', 'Okafor', 'Lindqvist', 'Moreau', 'Castellan', 'Navarro', 'Whitfield', 'Sorensen', 'Abernathy', 'Kowalski', 'Delacroix', 'Ferreira', 'Halloran']
const STREETS = ['Example', 'Sample', 'Demo', 'Maple Court', 'Riverside', 'Placeholder', 'Orchard', 'Cedar', 'Willow', 'Test']
const SUFFIX = ['St', 'Ave', 'Ln', 'Dr', 'Way']
const PLACES: [string, string][] = [['Springfield', 'TX'], ['Fairview', 'OH'], ['Riverton', 'GA'], ['Lakeside', 'FL'], ['Hillcrest', 'AZ'], ['Brookdale', 'NC']]
const TASKS = ['Call about the offer', 'Follow up on comps', 'Send contract for signature', 'Confirm walkthrough time', 'Check in with seller', 'Request payoff statement']
const TEXTS_IN = ['Yes I can talk after 5.', 'What is your best number?', 'Still thinking about it.', 'Can you come see the house Saturday?']
const TEXTS_OUT = ['Hi, this is Alex with Northwind. Do you have a minute?', 'Thanks for getting back to me! Let me run the numbers.', 'I can offer a quick close with no repairs needed.']

// Stage -> how many leads to seed.
const plan: [string, number][] = [
  ['a-new', 20], ['a-discovery', 14], ['a-contact', 14], ['a-dd', 8], ['a-offer-ready', 6], ['a-offers', 10],
  ['m-new', 3], ['m-nocontact', 2], ['m-contact', 2],
  ['c-unresp', 5], ['c-nurture', 4], ['c-responding', 2], ['c-resurfaced', 2], ['c-offer', 1],
  ['x-sold', 3], ['x-not-selling', 4], ['x-dead', 6],
  ['d-uc', 4], ['d-agent-needed', 3], ['d-found-agent', 2], ['d-agent-hired', 2], ['d-marketing', 4], ['d-evaluating', 3], ['d-accepted', 2],
  ['d-escrow', 3], ['d-cont-insp', 1], ['d-cont-loan', 1], ['d-ctc', 1], ['d-hold', 1], ['d-flip', 1], ['d-price-adj', 1],
  ['k-canceled', 3], ['k-stuck', 2], ['z-closed', 6],
]

export function generateCrmLeads(seed = 424242): Lead[] {
  const rng = mulberry32(seed)
  const pick = <T,>(a: readonly T[]) => a[Math.floor(rng() * a.length)]
  const between = (a: number, b: number) => a + rng() * (b - a)
  const round500 = (n: number) => Math.round(n / 500) * 500
  const now = DEMO_NOW.getTime()
  const leads: Lead[] = []
  let n = 0

  for (const [stageId, count] of plan) {
    const stage = stageById(stageId)!
    const isDeal = stage.board === 'dispo' || false
    for (let i = 0; i < count; i++) {
      n++
      const id = `ld_${String(n).padStart(4, '0')}`
      const dispoSide = stage.board === 'dispo'
      const stageAge = stageId.startsWith('c-') || stageId.startsWith('x-') ? between(20, 120) * D : between(0.3, dispoSide ? 20 : 9) * D
      const createdAt = now - stageAge - between(1, 30) * D
      const stageEnteredAt = now - stageAge
      const vendor = pick(vendors).name
      const rep = pick(acqReps)
      const nameless = stageId === 'a-new' && i < 4 // missed calls: named, but no address yet
      const empty = stageId === 'a-new' && i === 5
      const [city, state] = pick(PLACES)
      const first = pick(FIRST)
      const last = pick(LAST)
      const phone = `(555) 010-${String(Math.floor(rng() * 10000)).padStart(4, '0')}`
      const hasAddress = !nameless && !empty
      const asking = empty ? null : round500(between(120, 520) * 1000)
      const lastOffer = !empty && ['a-offer-ready', 'a-offers', 'c-offer'].includes(stageId) ? round500((asking ?? 200000) * between(0.7, 0.9)) : null
      const contractPrice = dispoSide || stageId === 'a-uc' ? round500((asking ?? 250000) * between(0.65, 0.85)) : null
      const cashMao = contractPrice ? contractPrice + round500(between(5, 120) * 1000) : asking ? round500(asking * 0.8) : null
      const projFee = contractPrice ? round500(between(8, 30) * 1000) : null
      const closed = stageId === 'z-closed'
      const tempRoll = rng()
      const temperature = tempRoll < 0.18 ? 'hot' : tempRoll < 0.4 ? 'warm' : tempRoll < 0.5 ? 'cold' : null
      const afterHours = rng() < 0.1 ? `${Math.floor(between(5, 11))}:${String(Math.floor(rng() * 60)).padStart(2, '0')} PM` : null

      const timeline: TimelineItem[] = [
        { id: `${id}_e0`, kind: 'system', at: createdAt, text: 'The lead came in to New Leads.', variant: 'stage', category: 'stage' },
        { id: `${id}_e1`, kind: 'system', at: createdAt + 60_000, text: `The lead went to ${rep.name}.`, variant: 'person', category: 'role' },
      ]
      if (stageId !== 'a-new') timeline.push({ id: `${id}_e2`, kind: 'system', at: stageEnteredAt, text: `The lead came in to ${stage.name}.`, variant: closed ? 'success' : 'stage', category: 'stage' })
      if (dispoSide) {
        const dispo = pick(dispoReps)
        timeline.push({ id: `${id}_e3`, kind: 'system', at: stageEnteredAt + 60_000, text: `An automation moved the lead to Under Contract on Under Contract.`, variant: 'automation', category: 'bot' })
        timeline.push({ id: `${id}_e4`, kind: 'system', at: stageEnteredAt + 120_000, text: `${dispo.name} became the operations rep.`, variant: 'person', category: 'role' })
      }

      const hasConvo = !empty && n % 7 === 0
      let calls = Math.floor(rng() * 6)
      let texts = Math.floor(rng() * 8)
      let lastContactAt: number | null = calls + texts > 0 ? now - between(0.2, 20) * D : null
      if (hasConvo) {
        let t = createdAt + H
        TEXTS_OUT.forEach((txt, k) => {
          timeline.push({ id: `${id}_m${k}o`, kind: 'message', at: t, channel: 'text', direction: 'out', text: txt, status: 'Delivered' })
          t += 40 * 60_000
          if (TEXTS_IN[k]) timeline.push({ id: `${id}_m${k}i`, kind: 'message', at: t, channel: 'text', direction: 'in', text: TEXTS_IN[k] })
          t += 3 * H
        })
        texts = TEXTS_OUT.length + TEXTS_IN.length
        if (n % 14 === 0) {
          timeline.push({
            id: `${id}_c1`, kind: 'call', at: t, direction: 'out', durationSec: 412, repId: rep.id, recording: 'call-recording.mp3',
            transcript: [`${rep.name.split(' ')[0]}: Thanks for taking my call. Tell me about the property.`, `${first}: It needs a new roof, but otherwise it is in decent shape.`, `${rep.name.split(' ')[0]}: Got it. What price were you hoping for?`, `${first}: Around ${asking ? '$' + asking.toLocaleString() : 'the asking price'}.`],
          })
          calls += 1
        }
        if (n % 21 === 0) timeline.push({ id: `${id}_em`, kind: 'message', at: t + H, channel: 'email', direction: 'out', subject: 'Your property and our offer', text: 'Thank you for your time today. Attached is a summary of the offer we discussed.' })
        lastContactAt = t
      }

      const tasks = rng() < 0.55 && !empty
        ? [{
            id: `${id}_t1`, text: pick(TASKS), dueAt: now + between(-3, 11) * D * (rng() < 0.5 ? 0.3 : 1), reminder: 'At the scheduled time',
            assigneeId: rep.id, done: false, doneAt: null, sync: false, repeat: null,
          }]
        : []

      const status = dispoSide && !closed && stageId !== 'k-canceled'
      const closes = dispoSide ? now + between(-12, 30) * D : null
      const lead: Lead = {
        id, createdAt, name: empty ? 'New lead' : `${first} ${last}`,
        source: pick(['Manual', 'Web form', 'Call', 'Text']), vendor, channel: channelOfVendor(vendor), campaign: `${vendor} · Always-on`,
        tags: rng() < 0.3 ? [pick(leadTagOptions)] : [], listingTags: rng() < 0.25 ? [pick(listingTagOptions)] : [],
        temperature, stageId, stageEnteredAt, ownerIds: { acq: rep.id, dispo: dispoSide ? pick(dispoReps).id : null, tc: dispoSide && n % 2 === 0 ? 'drew' : null, underwriter: null, manager: null },
        open: !dispoSide && rng() < 0.15, afterHours, botOn: rng() < 0.3,
        contacts: empty ? [] : [{ id: `${id}_c`, name: `${first} ${last}`, phone, email: `${first}.${last}@example.invalid`.toLowerCase(), role: 'Seller', primary: true }],
        properties: hasAddress ? [{ id: `${id}_p`, address: `${100 + Math.floor(rng() * 900)} ${pick(STREETS)} ${pick(SUFFIX)}`, city, state, zip: '00000', details: rng() < 0.4 ? { Bedrooms: String(2 + Math.floor(rng() * 3)), Bathrooms: String(1 + Math.floor(rng() * 3)), 'Year built': String(1950 + Math.floor(rng() * 60)) } : {} }] : [],
        money: { asking, lastOffer, arv: asking && !empty ? round500(asking * 1.15) : null, cashMao, rehab: asking && rng() < 0.5 ? round500(between(8, 45) * 1000) : null, novationMao: null, listPrice: dispoSide && rng() < 0.4 ? round500((contractPrice ?? 300000) * 1.3) : null, contractPrice, projFee, buyerPrice: dispoSide && rng() < 0.5 ? (contractPrice ?? 0) + (projFee ?? 0) : null, revenue: closed ? projFee : null, targetFee: dispoSide ? 15000 : null },
        novationHistory: [],
        dates: { closes, underContractOn: dispoSide ? stageEnteredAt : null, inspectionEnds: null, emdDue: null, wantsToSell: rng() < 0.3 ? pick(['ASAP', '30 days', '60 days']) : null },
        dealType: dispoSide ? pick(dealTypes) : null, buyerFunding: null, buyerEmd: null, lender: null, emdHeldBy: null,
        expenses: [], retrades: [], comps: [], payoff: null, ownerLookup: null, tcChecklist: [], customFields: {}, files: [], contractDocs: [], notes: [], tasks, appointments: [],
        timeline, calls, texts, lastContactAt, talkSec: calls * 180, triage: { buyers: [], agents: [], showings: [], offers: [], notInterested: [] },
        attribution: n % 9 === 0 ? { source: 'google', campaign: 'sell-fast-brand', adGroup: 'cash-offer', term: 'sell my house fast', landing: '/sell-your-house' } : null,
        realtor: dispoSide && rng() < 0.3 ? 'Keystone Realty' : null, titleCompany: dispoSide && rng() < 0.4 ? 'Harbor Title Co.' : null, buyer: dispoSide && rng() < 0.5 ? pick(buyers.filter((b) => b.kind === 'buyer')).name : null,
        reason: stageId.startsWith('x-') ? pick(['Not interested', 'Sold elsewhere', 'Wrong number']) : stageId === 'k-canceled' ? 'Buyer fell through' : stageId.startsWith('c-') ? 'Stopped responding' : null,
        archived: false, aiNotes: null,
      }
      if (dispoSide && !empty) lead.customFields = { dealScore: 6 + Math.floor(rng() * 4), reasonForSelling: 'Relocating', condition: 'Fair' }
      leads.push(lead)
      void isDeal; void status
    }
  }

  // Hand-tuned showcase leads: expenses / retrades / buyers / TC checklist / notes.
  const deals = leads.filter((l) => l.stageId === 'd-escrow' || l.stageId === 'd-ctc' || l.stageId === 'z-closed')
  deals.slice(0, 3).forEach((l, i) => {
    l.money.contractPrice = 425000
    l.money.cashMao = 539674
    l.money.projFee = 18000
    l.money.revenue = i === 2 ? 17500 : null
    l.dealType = 'Cash MLS'
    l.ownerIds.tc = 'drew'
    l.buyerFunding = 'Cash'
    l.expenses = [{ id: `${l.id}_x1`, label: 'Photos', amount: 150, date: now - 4 * D }, { id: `${l.id}_x2`, label: 'Title search', amount: 350, date: now - 2 * D }]
    l.retrades = i === 1 ? [{ id: `${l.id}_r1`, label: 'Roof repair credit', amount: 3000, date: now - D }] : []
    l.tcChecklist = tcItems.map((label, k) => ({ id: `${l.id}_tc${k}`, label, dueAt: now + (k - 3) * 2 * D, assigneeId: 'drew', done: k < 3 + i }))
    l.triage = { buyers: [{ id: `${l.id}_b1`, personId: 'by_1', date: now - 3 * D }], agents: [], showings: [{ id: `${l.id}_s1`, personId: 'by_2', date: now - 2 * D }], offers: [{ id: `${l.id}_o1`, personId: 'by_3', amount: 440000, date: now - D }], notInterested: [] }
    l.notes = [{ id: `${l.id}_n1`, text: 'Buyer is proof-of-funds verified. Closing at title company.', authorId: 'riley', at: now - 2 * D, pinned: false, audience: 'Everyone' }]
    l.novationHistory = [{ value: 520000, at: now - 9 * D }, { value: 539674, at: now - 3 * D }]
    l.money.novationMao = 539674
  })
  return leads
}
