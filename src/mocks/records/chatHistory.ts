import { DEMO_NOW } from '@/mocks/now'
import type { ChatThread } from '@/types/records'

const H = 3_600_000
const now = DEMO_NOW.getTime()
const m = (id: string, role: 'user' | 'assistant', text: string, ago: number) => ({ id, role, text, at: now - ago * H })

export const seedChats = (): ChatThread[] => [
  { id: 'ch1', title: 'How do I connect my email?', sharedWithMe: false, updatedAt: now - 2 * H, messages: [m('a', 'user', 'How do I connect my email?', 2), m('b', 'assistant', 'Open **Settings → Email**, choose your provider and follow the prompts.\n\n1. Pick the mailbox\n2. Approve access (demo: nothing is linked)\n3. Send a test message', 2)] },
  { id: 'ch2', title: 'Explain lead stages', sharedWithMe: false, updatedAt: now - 26 * H, messages: [m('c', 'user', 'Explain lead stages', 26), m('d', 'assistant', 'Leads move left to right: **New Leads**, **Discovery**, **Contact Made**, **Due Diligence**, **Offer Ready**, **Offers Made**, **Under Contract**.', 26)] },
  { id: 'ch3', title: 'What does under MAO mean?', sharedWithMe: true, updatedAt: now - 50 * H, messages: [m('e', 'user', 'What does under MAO mean?', 50), m('f', 'assistant', '**Under MAO** is Cash MAO minus the contract price. Positive means you bought below your maximum offer.', 50)] },
  { id: 'ch4', title: 'Set up a drip campaign', sharedWithMe: false, updatedAt: now - 75 * H, messages: [m('g', 'user', 'Set up a drip campaign', 75), m('h', 'assistant', 'Go to **Automations**, create a drip, add steps with delays, then attach it to a stage.', 75)] },
  { id: 'ch5', title: 'How do I send a contract?', sharedWithMe: true, updatedAt: now - 100 * H, messages: [m('i', 'user', 'How do I send a contract?', 100), m('j', 'assistant', 'Open **Contracts**, press **Send**, pick a template and a deal, then review the signers.', 100)] },
  { id: 'ch6', title: 'Where do buyers live?', sharedWithMe: false, updatedAt: now - 140 * H, messages: [m('k', 'user', 'Where do buyers live?', 140), m('l', 'assistant', 'Buyers live in the **Operations Database** under the Buyers tab.', 140)] },
]
