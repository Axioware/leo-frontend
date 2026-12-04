import { DEMO_NOW } from '@/mocks/now'
import type { EmailThread } from '@/types/comms'

const now = DEMO_NOW.getTime()
const H = 3_600_000

export const seedEmails: EmailThread[] = [
  { id: 'em1', subject: 'Re: Offer for 100 Example Lane', from: 'Amy Carino', fromEmail: 'amy.carino@example.invalid', snippet: 'Thanks for the offer, I would like to discuss the closing date…', at: now - 5 * H, count: 2, unread: true,
    messages: [{ id: 'm1', from: 'Atlas Homes', at: now - 30 * H, body: 'Hi Amy,\n\nAttached is our offer summary for 100 Example Lane.\n\nBest, Blake' }, { id: 'm2', from: 'Amy Carino', at: now - 5 * H, body: 'Thanks for the offer, I would like to discuss the closing date. Could we move it two weeks?' }] },
  { id: 'em2', subject: 'Title commitment received', from: 'Harbor Title Co.', fromEmail: 'orders@harbor-title.example', snippet: 'The commitment for 318 Test Lane is attached for your review.', at: now - 26 * H, count: 1, unread: false, messages: [{ id: 'm3', from: 'Harbor Title Co.', at: now - 26 * H, body: 'The commitment for 318 Test Lane is attached for your review.' }] },
  { id: 'em3', subject: 'Question about the inspection', from: 'Braham Singh', fromEmail: 'braham@example.invalid', snippet: 'Do you need access to the back unit for the inspection?', at: now - 3 * 24 * H, count: 3, unread: false,
    messages: [{ id: 'm4', from: 'Atlas Homes', at: now - 4 * 24 * H, body: 'Inspection is scheduled for Thursday.' }, { id: 'm5', from: 'Braham Singh', at: now - 3.5 * 24 * H, body: 'Great. Do you need access to the back unit?' }, { id: 'm6', from: 'Atlas Homes', at: now - 3 * 24 * H, body: 'Yes please, we will bring a lockbox.' }] },
  { id: 'em4', subject: 'Welcome to your weekly digest', from: 'Atlas CRM', fromEmail: 'digest@atlas-crm.example', snippet: 'Your team activity summary is ready.', at: now - 5 * 24 * H, count: 1, unread: false, messages: [{ id: 'm7', from: 'Atlas CRM', at: now - 5 * 24 * H, body: 'Your team activity summary is ready.' }] },
]
