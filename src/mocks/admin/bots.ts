import { DEMO_NOW } from '@/mocks/now'
import type { Bot, Review } from '@/types/admin'

const now = DEMO_NOW.getTime()
export const defaultOpeners = [
  'Hi {first_name}, this is Riley with {company}. Saw your request about {address}. Still looking to sell? Text STOP to opt out.',
  'Hi {first_name}, Riley here from {company}. Is {address} still on the table? Text STOP to opt out.',
  'Hey {first_name}, it is Riley at {company}. Quick question about {address}. Text STOP to opt out.',
  'Hi {first_name}, Riley with {company}. Do you have a minute about {address}? Text STOP to opt out.',
]
export const seedBots = (): Bot[] => [{
  id: 'b1', name: 'Riley', isDefault: true, on: true, textsFrom: 'auto', hours: 'any', qualify: 'book', greet: true, officeClock: 'any', sellerClock: 'day', openers: defaultOpeners, context: '', nudges: 1, nudgeAfter: '15 minutes, then an hour',
  unowned: 'next', onMarket: 'next', lowEquity: 'next', checkBack: true, stages: [],
}]
export const qualifyOptions = [
  { v: 'qualify', label: 'Qualify only', desc: 'Find out if the seller is motivated, then hand off.' }, { v: 'book', label: 'Book first', desc: 'Push for an appointment before anything else.' },
  { v: 'both', label: 'Qualify then book', desc: 'Ask the key questions, then offer times.' }, { v: 'motivated', label: 'Motivated only', desc: 'Only hand off sellers who sound ready to move.' },
]
export const seedReviews = (): Review[] => [
  ['Discovery call', 'Grades the first real conversation with a seller.'], ['Cash Offer call', 'Grades how the cash offer is presented.'], ['Concierge Offer call', 'Grades the full-service offer presentation.'], ['Cash to Concierge Pivot', 'Grades moving a seller from cash to concierge.'],
].map(([name, description], i) => ({
  id: `r${i + 1}`, name, description, version: 1, scripts: i === 0 ? ['sop-followup'] : [], history: [{ version: 1, at: now - 20 * 86_400_000, note: 'Created' }],
  criteria: [{ id: 'c1', label: 'Followed the script', weight: 30 }, { id: 'c2', label: 'Built rapport', weight: 30 }, { id: 'c3', label: 'Asked about motivation', weight: 40 }],
}))
export const models = [
  { id: 'm1', name: 'Demo Model 1', inPrice: 2.5, outPrice: 12.5, recommended: true }, { id: 'm2', name: 'Demo Model Mini', inPrice: 0.4, outPrice: 1.6, recommended: false }, { id: 'm3', name: 'Demo Model Max', inPrice: 6, outPrice: 30, recommended: false },
]
export const aiSpend = [3.2, 4.1, 2.8, 5.4, 3.9, 4.6, 2.2, 3.3, 4.8, 5.1, 3.7, 4.2, 2.9, 3.6]
