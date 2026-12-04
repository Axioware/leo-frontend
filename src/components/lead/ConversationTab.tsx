import { useMemo, useState } from 'react'
import { Filter, Lock, Upload } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { ConversationTimeline } from '@/components/crm/timeline/ConversationTimeline'
import { Composer } from '@/components/lead/Composer'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { demoNow } from '@/mocks/now'
import { useCrmStore } from '@/stores/crm.store'
import type { Lead, TimelineItem } from '@/types/crm'

const messageFilters = [['texts', 'Texts'], ['calls', 'Calls'], ['emails', 'Emails']] as const
const activityFilters = [['appointments', 'Appointments'], ['stage', 'Stage moves'], ['role', 'Role changes'], ['contracts', 'Contracts'], ['drips', 'Drips'], ['bot', 'Bot']] as const
const all = [...messageFilters, ...activityFilters].map(([k]) => k as string)

const keyOf = (it: TimelineItem): string => {
  if (it.kind === 'message') return it.channel === 'text' ? 'texts' : 'emails'
  if (it.kind === 'call') return 'calls'
  if (it.kind === 'system') return it.category === 'other' ? 'stage' : it.category === 'appointment' ? 'appointments' : it.category === 'contract' ? 'contracts' : it.category === 'drip' ? 'drips' : it.category
  return 'notes'
}

export function ConversationTab({ lead }: { lead: Lead }) {
  const [params] = useSearchParams()
  const addTimeline = useCrmStore((s) => s.addTimeline)
  const [on, setOn] = useState<string[]>(all)
  const [notes, setNotes] = useState(false)
  const [allContacts, setAllContacts] = useState(false)
  const [upload, setUpload] = useState(false)
  const [fileName, setFileName] = useState('')
  const contactFilter = params.get('contact')
  const multi = lead.contacts.length > 1

  const items = useMemo(() => {
    const noteItems: TimelineItem[] = notes ? lead.notes.map((n) => ({ id: n.id, kind: 'note', at: n.at, text: n.text, authorId: n.authorId })) : []
    return [...lead.timeline, ...noteItems]
      .filter((it) => it.kind === 'note' || on.includes(keyOf(it)))
      .filter((it) => it.kind !== 'message' || !contactFilter || allContacts || !it.contactId || it.contactId === contactFilter)
      .sort((a, b) => a.at - b.at)
  }, [lead.timeline, lead.notes, notes, on, contactFilter, allContacts])

  const toggle = (k: string) => setOn((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]))
  const allActivityOn = activityFilters.every(([k]) => on.includes(k))
  const toggleAllActivity = () => setOn((s) => (allActivityOn ? s.filter((k) => !activityFilters.some(([a]) => a === k)) : [...new Set([...s, ...activityFilters.map(([k]) => k as string)])]))
  const addRecording = () => {
    addTimeline(lead.id, { id: `up_${demoNow()}`, kind: 'call', at: demoNow(), direction: 'out', durationSec: 287, repId: lead.ownerIds.acq, recording: fileName, transcript: ['Rep: Thanks for your time today.', 'Seller: Happy to talk about the house.', 'Rep: (Generated demo transcript. No audio is uploaded.)'] })
    setUpload(false); setFileName('')
  }
  const cb = 'flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-ink/5'
  return (
    <div className="flex min-h-[60vh] flex-col">
      <div className="flex flex-wrap items-center gap-3 pb-2">
        <Popover>
          <PopoverTrigger className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10" aria-label="Conversation filter"><Filter className="size-3.5" aria-hidden />Conversation</PopoverTrigger>
          <PopoverContent align="start" className="w-56 gap-0 border border-line bg-surface p-2">
            <p className="text-eyebrow px-2 py-1">Messages</p>
            {messageFilters.map(([k, l]) => <label key={k} className={cb}><input type="checkbox" checked={on.includes(k)} onChange={() => toggle(k)} className="accent-[var(--brand-strong)]" />{l}</label>)}
            <p className="text-eyebrow px-2 pt-2 pb-1">Activity</p>
            <label className={cb}><input type="checkbox" checked={allActivityOn} onChange={toggleAllActivity} className="accent-[var(--brand-strong)]" />All activity</label>
            {activityFilters.map(([k, l]) => <label key={k} className={cb}><input type="checkbox" checked={on.includes(k)} onChange={() => toggle(k)} className="accent-[var(--brand-strong)]" />{l}</label>)}
            <button type="button" onClick={() => setUpload(true)} className="mt-1 flex items-center gap-2 rounded-md border-t border-line px-2 py-2 text-xs text-brand hover:bg-ink/5"><Upload className="size-3.5" aria-hidden />Upload call recording</button>
          </PopoverContent>
        </Popover>
        <span className="ml-auto flex items-center gap-4 text-xs">
          {multi && <label className="flex items-center gap-2">All contacts<input type="checkbox" role="switch" checked={allContacts} onChange={(e) => setAllContacts(e.target.checked)} className="accent-[var(--brand-strong)]" /></label>}
          <label className="flex items-center gap-1.5"><Lock className="size-3 text-muted" aria-hidden />Team notes<input type="checkbox" role="switch" checked={notes} onChange={(e) => setNotes(e.target.checked)} className="accent-[var(--brand-strong)]" /></label>
        </span>
      </div>
      <div className="flex-1"><ConversationTimeline items={items} /></div>
      <Composer lead={lead} />
      <Dialog open={upload} onOpenChange={setUpload}>
        <DialogContent className="sm:max-w-sm"><DialogTitle>Upload call recording</DialogTitle><DialogDescription>Pick an audio file. Nothing is uploaded; a demo transcript is generated.</DialogDescription>
          <input type="file" accept="audio/*" aria-label="Recording file" onChange={(e) => setFileName(e.target.files?.[0]?.name ?? '')} className="text-xs" />
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setUpload(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button><button type="button" disabled={!fileName} onClick={addRecording} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Add to conversation</button></div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
