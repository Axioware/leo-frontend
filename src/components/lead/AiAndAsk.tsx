import { useUiStore } from '@/stores/ui.store'
import { useState } from 'react'
import { format } from 'date-fns'
import { Lock, Plus, Send, Sparkles, Maximize2 } from 'lucide-react'
import { Card } from '@/components/ui-shared/Card'
import { EmptyState } from '@/components/ui-shared/EmptyState'
import { SegmentedControl } from '@/components/ui-shared/SegmentedControl'
import { brand } from '@/config/brand'
import { firstName, leadFullAddress, lastTouch, openTasks, taskDueText } from '@/lib/crm'
import { formatMoney } from '@/lib/format'
import { personName } from '@/mocks/management/people'
import { stageById, pipelineOfStage } from '@/mocks/crm/pipelines'
import { getDataset } from '@/mocks/management/dataset'
import { useCrmStore } from '@/stores/crm.store'
import { cn } from '@/lib/utils'
import type { Lead } from '@/types/crm'

const sections: [keyof NonNullable<Lead['aiNotes']>, string, string, boolean][] = [
  ['summary', 'Deal summary', 'Where the deal stands right now, the latest development, what\'s pending, and any risk. Rewritten as the team works the deal.', false],
  ['rapport', 'Rapport points', 'Personal details from your calls with {First} land here, skim before dialing to pick the relationship back up.', false],
  ['property', 'Property details', 'Condition, repairs, systems, occupancy, everything stated about the property, in bullets.', false],
  ['motivation', 'Motivation', 'Why the seller is selling and how urgent it is.', false],
  ['timeline', 'Timeline', 'When the seller wants to close.', true],
  ['price', 'Price expectations', 'What the seller wants and what they would take.', true],
  ['objections', 'Objections', 'What is holding the seller back.', true],
]

export function AiNotes({ lead, goToTasks }: { lead: Lead; goToTasks: () => void }) {
  const [view, setView] = useState<'notes' | 'manager'>('notes')
  const [building, setBuilding] = useState(false)
  const patchLead = useCrmStore((s) => s.patchLead)
  const open = openTasks(lead)
  const first = firstName(lead)
  const reviews = getDataset().reviews.filter((r) => r.leadId === lead.id)
  const build = () => {
    setBuilding(true)
    window.setTimeout(() => {
      const stage = stageById(lead.stageId)?.name
      patchLead(lead.id, () => ({ aiNotes: {
        summary: `${lead.name} is in ${stage}. ${lead.money.lastOffer ? `Last offer was ${formatMoney(lead.money.lastOffer)}.` : 'No offer has been made yet.'} ${open[0] ? `Next up: ${open[0].text}.` : 'No open tasks.'} (Generated demo text.)`,
        rapport: `• ${first} prefers texts after 5 PM.\n• Mentioned a family move this spring.`, property: `• ${leadFullAddress(lead)}\n• Roof is older; systems reported working.`, motivation: `• Relocating and wants a quick, no-repair sale.`,
        timeline: '• Wants to close within 30–45 days.', price: `• Asking ${formatMoney(lead.money.asking)}, open to a fair cash offer.`, objections: '• Worried about listing fees and showings.',
      } }))
      setBuilding(false)
    }, 800)
  }
  return (
    <div className="space-y-4">
      <SegmentedControl label="AI view" value={view} onChange={setView} options={[{ value: 'notes', label: 'Notes' }, { value: 'manager', label: 'Manager analysis' }]} />
      {view === 'manager' ? (
        // NOT observed in the reference; the Stage 2 call-review data is keyed to a different lead set, so this is usually empty.
        reviews.length ? <Card>{reviews.map((r) => <p key={r.id} className="text-xs">{r.overview}</p>)}</Card> : <Card><EmptyState title="No call reviews for this lead yet." /></Card>
      ) : (
        <>
          <Card className="flex items-center justify-between gap-3">
            <div><p className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="size-4 text-brand" aria-hidden />AI notes</p>
              {!lead.aiNotes && <p className="mt-1 text-xs text-amber-300">Not built yet - a team note and a stage move to read.</p>}</div>
            <button type="button" onClick={build} disabled={building} className="h-8 rounded-lg bg-brand-strong px-3 text-xs font-medium text-white disabled:opacity-60">{building ? 'Building…' : lead.aiNotes ? 'Rebuild notes' : 'Build notes'}</button>
          </Card>
          <Card className="border-danger/50">
            <div className="flex items-center justify-between"><p className="text-eyebrow">Open tasks <span className="ml-1 rounded-full bg-danger px-1.5 text-[10px] text-white">{open.length}</span></p><button type="button" onClick={goToTasks} className="text-xs text-brand hover:underline">Go to Tasks</button></div>
            <ul className="mt-2 space-y-1 text-xs">{open.length === 0 && <li className="text-muted">Nothing open.</li>}{open.map((t) => <li key={t.id} className="flex justify-between gap-2"><span>○ {t.text}</span><span className={taskDueText(t).overdue ? 'text-danger' : 'text-muted'}>{taskDueText(t).text} · {personName(t.assigneeId)}</span></li>)}</ul>
          </Card>
          {sections.map(([key, title, hint, inferred]) => (
            <Card key={key}>
              <p className="text-eyebrow mb-2">{title}{inferred && <span className="ml-2 normal-case tracking-normal text-muted-2">(inferred)</span>}</p>
              {lead.aiNotes ? <p className="whitespace-pre-wrap text-xs">{lead.aiNotes[key]}</p> : <p className="rounded-lg border border-dashed border-line p-3 text-xs text-muted">{hint.replace('{First}', first)}</p>}
            </Card>
          ))}
        </>
      )}
    </div>
  )
}

interface Msg { id: number; from: 'me' | 'bot'; text: string }
const chips = ['When did we last talk to this seller, and what did we offer?', 'What stage is this deal in, and who is on it?', 'How do I send a contract from this lead?']

function reply(q: string, lead: Lead): string {
  const stage = stageById(lead.stageId)?.name
  const pipe = pipelineOfStage(lead.stageId)?.name
  if (/last talk|offer/i.test(q)) return `The last contact with ${lead.name} was ${lastTouch(lead)}. ${lead.money.lastOffer ? `The last offer was ${formatMoney(lead.money.lastOffer)}.` : 'No offer has been made yet.'}`
  if (/stage|who is on/i.test(q)) return `${lead.name} is in ${stage} (${pipe}). Acquisitions: ${personName(lead.ownerIds.acq, 'unassigned')}. Dispo: ${personName(lead.ownerIds.dispo, 'unassigned')}. TC: ${personName(lead.ownerIds.tc, 'unassigned')}.`
  if (/contract/i.test(q)) return 'Open the Deal tab, scroll to Files → Contracts and choose Generate document. In this demo it creates a draft only; nothing is sent.'
  return `I can read this lead's data. For example: ${lead.name}, ${leadFullAddress(lead)}, asking ${formatMoney(lead.money.asking)}, ${lead.tasks.filter((t) => !t.done).length} open task(s), added ${format(lead.createdAt, 'MMM d')}. (Canned demo reply.)`
}

export function AskAssistant({ lead }: { lead: Lead }) {
  const toast = useUiStore((s) => s.showToast)
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [typing, setTyping] = useState(false)
  const [mode, setMode] = useState('Standard mode')
  const ask = (q: string) => {
    if (!q.trim()) return
    setMsgs((m) => [...m, { id: m.length, from: 'me', text: q }]); setText(''); setTyping(true)
    window.setTimeout(() => { setMsgs((m) => [...m, { id: m.length, from: 'bot', text: reply(q, lead) }]); setTyping(false) }, 700)
  }
  return (
    <Card className="space-y-3">
      <div className="flex items-center gap-2"><span className="flex size-8 items-center justify-center rounded-lg bg-brand/15 text-brand"><Sparkles className="size-4" aria-hidden /></span><p className="text-sm font-semibold">Ask {brand.assistantName}</p>
        <span className="ml-auto flex gap-1"><button type="button" aria-label="New chat" onClick={() => setMsgs([])} className="rounded-md p-1.5 text-muted hover:text-ink"><Plus className="size-4" /></button><button type="button" aria-label="Expand" onClick={() => toast('Simulated: expanded view is not available in the demo.')} className="rounded-md p-1.5 text-muted hover:text-ink"><Maximize2 className="size-4" /></button></span></div>
      <div role="radiogroup" aria-label="Mode" className="inline-flex rounded-lg border border-line p-0.5 text-xs">
        {['Standard mode', 'Empire mode'].map((m) => <button key={m} type="button" role="radio" aria-checked={mode === m} title={m === 'Empire mode' ? 'Available on a higher plan' : undefined} onClick={() => m === 'Standard mode' && setMode(m)} className={cn('flex items-center gap-1.5 rounded-md px-3 py-1', mode === m ? 'bg-brand-strong text-white' : 'text-muted', m === 'Empire mode' && 'cursor-not-allowed opacity-60')}>{m === 'Empire mode' && <Lock className="size-3" aria-hidden />}{m}</button>)}
      </div>
      {msgs.length === 0 ? (
        <div className="space-y-2"><p className="text-xs text-muted">{brand.assistantName} can read this workspace's CRM data, this lead included, knows how the app works, and answers from your own SOPs.</p>
          <div className="flex flex-wrap gap-2">{chips.map((c) => <button key={c} type="button" onClick={() => setText(c)} className="rounded-full border border-line px-3 py-1 text-left text-[11px] hover:bg-ink/5">{c}</button>)}</div></div>
      ) : (
        <ul className="max-h-80 space-y-2 overflow-y-auto" aria-live="polite">{msgs.map((m) => <li key={m.id} className={cn('max-w-[85%] rounded-2xl px-3 py-2 text-xs', m.from === 'me' ? 'ml-auto bg-brand-strong text-white' : 'bg-ink/10')}>{m.text}</li>)}{typing && <li className="text-xs text-muted">{brand.assistantName} is typing…</li>}</ul>
      )}
      <form onSubmit={(e) => { e.preventDefault(); ask(text) }} className="flex gap-2"><input aria-label={`Ask ${brand.assistantName}`} value={text} onChange={(e) => setText(e.target.value)} placeholder={`Ask ${brand.assistantName}…`} className="h-9 flex-1 rounded-lg border border-line bg-paper px-3 text-xs" />
        <button type="submit" aria-label="Send" className="flex size-9 items-center justify-center rounded-lg bg-brand-strong text-white"><Send className="size-4" /></button></form>
    </Card>
  )
}
