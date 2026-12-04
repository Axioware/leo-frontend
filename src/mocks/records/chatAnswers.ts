export interface ChatContext {
  thisMonth: { label: string; contracts: number; net: number; profit: number }
  lastMonth: { label: string; contracts: number; net: number; profit: number }
  underContractLastMonth: { address: string; seller: string; price: number }[]
}
export interface ChatAnswer { text: string; sopId?: string }

const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const delta = (a: number, b: number) => (b === 0 ? '—' : `${a >= b ? '+' : '−'}${Math.abs(Math.round(((a - b) / b) * 100))}%`)

export const suggestedQuestions = [
  { icon: 'data' as const, text: 'How did we do this month compared with last month?' },
  { icon: 'data' as const, text: 'List the deals that went under contract last month' },
  { icon: 'help' as const, text: "What's our follow-up process for a brand-new seller lead?" },
  { icon: 'help' as const, text: 'How do I set up a drip campaign?' },
]

const followUps = '\n\nYou could also ask:\n- How do I connect my email?\n- What does under MAO mean?\n- How do I send a contract?'

/** Keyword rules, evaluated in order. No AI is involved. */
export function answerFor(question: string, ctx: ChatContext): ChatAnswer {
  const q = question.toLowerCase()
  if (/\bemail\b/.test(q) && /(connect|set up|setup|link)/.test(q)) {
    return { text: '**Connect your email** (demo steps, nothing is linked):\n\n1. Open **Settings → Email**\n2. Choose your provider\n3. Approve access\n   - Atlas only reads threads on your leads\n   - You can disconnect any time\n4. Send a test message from a lead\n\nSee the User Manual: [Settings](/settings).' }
  }
  if (/drip/.test(q)) {
    return { text: '**Set up a drip campaign**\n\n1. Open **Automations** and create a new drip\n2. Add steps and set the delay for each (at least a day apart)\n3. Turn on **stop on reply**\n4. Attach the drip to a stage, for example `New Leads`\n\nSee the SOP: [Drip Campaign Standards](/sops/sop-drip).', sopId: 'sop-drip' }
  }
  if (/follow[- ]?up|new seller|new lead/.test(q)) {
    return { text: '**Follow-up for a brand-new seller lead** (from your SOP):\n\n1. Open the lead within *five minutes*\n2. Call first; if no answer, leave a short voicemail\n3. Send the intro text within one minute of the call\n4. Log the attempt and set a task for tomorrow morning\n5. On contact, ask *why* they are selling before talking price\n\n> Texts sent between 9 AM and 8 PM local time get far better replies.\n\nRead the full document: [New Seller Lead Follow-Up](/sops/sop-followup).', sopId: 'sop-followup' }
  }
  if (/this month|compared|last month.*(vs|compare)|how did we do/.test(q)) {
    const t = ctx.thisMonth, l = ctx.lastMonth
    return { text: `Here is the comparison (demo numbers):\n\n| Metric | ${t.label} | ${l.label} | Change |\n| --- | --- | --- | --- |\n| Contracts | ${t.contracts} | ${l.contracts} | ${delta(t.contracts, l.contracts)} |\n| Net leads | ${t.net} | ${l.net} | ${delta(t.net, l.net)} |\n| Profit | ${money(t.profit)} | ${money(l.profit)} | ${delta(t.profit, l.profit)} |\n\n${t.label} is still early, so the totals are small so far.` }
  }
  if (/under contract/.test(q) && /(list|which|deals|last month)/.test(q)) {
    const rows = ctx.underContractLastMonth.slice(0, 6)
    return { text: rows.length ? `**${rows.length} deals went under contract last month:**\n\n${rows.map((r) => `- **${r.address}** · ${r.seller} · ${money(r.price)}`).join('\n')}` : 'No deals went under contract last month in the demo data.' }
  }
  if (/contract/.test(q) && /(send|generate)/.test(q)) {
    return { text: '**Send a contract**\n\n1. Open **Contracts** and press **Send**\n2. Pick *Use a template* or *One-time contract*\n3. Choose the deal and check the filled fields\n4. Add the signers and review\n\nIn this demo nothing is actually sent.' }
  }
  if (/under mao|mao/.test(q)) {
    return { text: '**Under MAO** is `Cash MAO − contract price`. A positive number means you bought below your maximum allowable offer.' }
  }
  if (/stage/.test(q)) {
    return { text: 'Leads move through **New Leads → Discovery → Contact Made → Due Diligence → Offer Ready → Offers Made → Under Contract**.' }
  }
  return { text: `I'm a demo assistant, so I can only answer a few sample questions. Try one of the ideas below.${followUps}` }
}
