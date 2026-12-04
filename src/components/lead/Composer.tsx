import { useState } from 'react'
import { ChevronDown, Clock, Mic, Paperclip, Phone, Pin, Plus, Send } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { firstName, leadPhone } from '@/lib/crm'
import { fakeLines, mergeValues, messageTemplates } from '@/mocks/crm/templates'
import { useCrmStore } from '@/stores/crm.store'
import { useUiStore } from '@/stores/ui.store'
import { cn } from '@/lib/utils'
import type { Lead } from '@/types/crm'

const chip = 'inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-[11px] hover:bg-ink/10'
const times = ['Now', '2:05 PM PT', '3:00 PM PT', 'Tomorrow 9:00 AM PT']

/** Simulated composer: nothing is sent anywhere; sending appends a local bubble. */
export function Composer({ lead }: { lead: Lead }) {
  const sendMessage = useCrmStore((s) => s.sendMessage)
  const toast = useUiStore((s) => s.showToast)
  const [mode, setMode] = useState<'text' | 'email'>('text')
  const [text, setText] = useState('')
  const [subject, setSubject] = useState('')
  const [time, setTime] = useState(times[1])
  const [line, setLine] = useState(fakeLines[0].id)
  const trailing = text.match(/(^|\s)(\/\S*|\{\S*)$/)?.[2] ?? null
  const name = firstName(lead)
  const fill = (s: string) => s.replace('{first_name}', name).replace('{address}', lead.properties[0]?.address ?? 'the property').replace('{user_first_name}', 'Alex')
  const apply = (insert: string) => setText((t) => t.replace(/(\/\S*|\{\S*)$/, '') + insert)
  const send = (scheduled: boolean) => {
    if (!text.trim() || (mode === 'email' && !subject.trim())) return
    sendMessage(lead.id, { channel: mode, text: text.trim(), subject: mode === 'email' ? subject.trim() : undefined })
    toast(scheduled ? 'Scheduled (demo only, nothing is sent)' : 'Message added to the conversation (demo only, nothing is sent)')
    setText(''); setSubject('')
  }
  return (
    <div className="sticky bottom-0 z-20 border-t border-line bg-surface p-3 sm:px-6">
      <div className="mx-auto max-w-[1040px] space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => toast('Calling is disabled in the demo')} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-success px-3 text-xs font-semibold text-white"><Phone className="size-3.5" aria-hidden />Call</button>
          <div role="radiogroup" aria-label="Channel" className="inline-flex rounded-lg border border-line p-0.5">{(['text', 'email'] as const).map((m) => <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={cn('rounded-md px-3 py-1 text-xs capitalize', mode === m ? 'bg-brand-strong text-white' : 'text-muted')}>{m}</button>)}</div>
          <span className="text-[11px] text-muted">To {lead.name} · {mode === 'text' ? leadPhone(lead) || 'no phone' : lead.contacts[0]?.email || 'no email'}</span>
        </div>
        <div className="relative">
          {mode === 'email' && <input aria-label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="mb-1 h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs" />}
          <textarea aria-label="Message" value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder={`${mode === 'text' ? 'Text' : 'Email'} ${name}… ("/" for a template, "{" for a value)`} className="w-full resize-none rounded-lg border border-line bg-paper p-2.5 text-xs outline-none placeholder:text-muted-2 focus-visible:border-brand" />
          {trailing && (
            <div role="listbox" aria-label={trailing.startsWith('/') ? 'Templates' : 'Values'} className="absolute bottom-full left-0 z-30 mb-1 w-64 rounded-lg border border-line bg-surface p-1 shadow-lg">
              {trailing.startsWith('/') ? messageTemplates.filter((t) => `/${t.name}`.toLowerCase().includes(trailing.toLowerCase())).map((t) => <button key={t.id} type="button" role="option" aria-selected={false} onClick={() => apply(fill(t.body))} className="block w-full rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5">{t.name}</button>)
                : mergeValues.filter((m) => m.startsWith(trailing)).map((m) => <button key={m} type="button" role="option" aria-selected={false} onClick={() => apply(m)} className="block w-full rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5">{m}</button>)}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Popover><PopoverTrigger className={chip}><Clock className="size-3.5" aria-hidden />{time}</PopoverTrigger>
            <PopoverContent align="start" className="w-48 gap-0 border border-line bg-surface p-1">{times.map((t) => <button key={t} type="button" onClick={() => setTime(t)} className="rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5">{t}</button>)}</PopoverContent></Popover>
          <label className={cn(chip, 'border-violet-500/50')}><Pin className="size-3.5 text-violet-300" aria-hidden /><select aria-label="From line" value={line} onChange={(e) => setLine(e.target.value)} className="bg-transparent outline-none">{fakeLines.map((l) => <option key={l.id} value={l.id}>{l.number} · Alex's line</option>)}</select></label>
          <Popover><PopoverTrigger className={chip} aria-label="Attach"><Plus className="size-3.5" aria-hidden /></PopoverTrigger>
            <PopoverContent align="start" className="w-40 gap-0 border border-line bg-surface p-1">{['File', 'Template'].map((l) => <button key={l} type="button" onClick={() => toast(`${l} attach is simulated`)} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5"><Paperclip className="size-3" />{l}</button>)}</PopoverContent></Popover>
          <Popover><PopoverTrigger className={chip}>Templates <ChevronDown className="size-3" aria-hidden /></PopoverTrigger>
            <PopoverContent align="start" className="w-56 gap-0 border border-line bg-surface p-1">{messageTemplates.map((t) => <button key={t.id} type="button" onClick={() => setText(fill(t.body))} className="rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5">{t.name}</button>)}</PopoverContent></Popover>
          <button type="button" aria-label="Dictate (simulated)" onClick={() => toast('Dictation is simulated in the demo')} className={chip}><Mic className="size-3.5" aria-hidden /></button>
          <span className="ml-auto inline-flex">
            <button type="button" onClick={() => send(false)} disabled={!text.trim()} className="inline-flex h-8 items-center gap-1.5 rounded-l-lg bg-brand-strong px-3 text-xs font-medium text-white disabled:opacity-50"><Send className="size-3.5" aria-hidden />Send</button>
            <Popover><PopoverTrigger aria-label="Send options" className="inline-flex h-8 items-center rounded-r-lg border-l border-white/20 bg-brand-strong px-1.5 text-white"><ChevronDown className="size-3.5" aria-hidden /></PopoverTrigger>
              <PopoverContent align="end" className="w-40 gap-0 border border-line bg-surface p-1"><button type="button" onClick={() => send(false)} className="rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5">Send now</button><button type="button" onClick={() => send(true)} className="rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5">Schedule send</button></PopoverContent></Popover>
          </span>
        </div>
      </div>
    </div>
  )
}
