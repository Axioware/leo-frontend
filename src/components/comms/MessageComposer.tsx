import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Clock, Mic, Paperclip, Phone, Send } from 'lucide-react'
import { LineSelector } from '@/components/comms/LineSelector'
import { MergeFieldPicker } from '@/components/comms/MergeFieldPicker'
import { TemplatePicker } from '@/components/comms/TemplatePicker'
import { useSimulatedToast } from '@/components/comms/useSimulatedToast'
import { useTokenPicker, type PickerItem } from '@/components/comms/useTokenPicker'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { allMergeFields, fieldValues, renderMergeFields, type MergeContext } from '@/lib/merge-fields'
import { isMac } from '@/lib/platform'
import { cn } from '@/lib/utils'
import type { Draft } from '@/stores/comms.store'

interface MessageComposerProps {
  contactName: string
  phone: string
  email?: string
  lineId: string
  onLineChange: (id: string) => void
  draft: Draft
  onDraft: (patch: Partial<Draft>) => void
  onSend: (m: { channel: 'text' | 'email'; body: string; subject?: string; scheduled?: boolean }) => void
  onCall?: () => void
  context: MergeContext
  templates: { id: string; name: string; body: string }[]
  localTime?: string
}

const chip = 'inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-[11px] hover:bg-ink/10 focus-visible:outline-1 focus-visible:outline-brand'

export function MessageComposer({ contactName, phone, email, lineId, onLineChange, draft, onDraft, onSend, onCall, context, templates, localTime = '2:05 PM' }: MessageComposerProps) {
  const simulated = useSimulatedToast()
  const area = useRef<HTMLTextAreaElement>(null)
  const [goodTime, setGoodTime] = useState(false)
  const [recording, setRecording] = useState(false)
  const first = contactName.split(' ')[0]
  const values = fieldValues(context)

  const mergeItems: PickerItem[] = allMergeFields.map((f) => ({ id: f, label: `{{${f}}}`, sub: values[f] || undefined, insert: `{{${f}}}` }))
  const tplItems: PickerItem[] = templates.map((t) => ({ id: t.id, label: t.name, sub: t.body, insert: renderMergeFields(t.body, context) }))
  const merge = useTokenPicker({ text: draft.text, setText: (text) => onDraft({ text }), trigger: '{', items: mergeItems })
  const tpl = useTokenPicker({ text: draft.text, setText: (text) => onDraft({ text }), trigger: '/', items: tplItems })

  useEffect(() => {
    if (!recording) return
    const t = window.setTimeout(() => { setRecording(false); simulated('no microphone was used.') }, 3000)
    return () => window.clearTimeout(t)
  }, [recording, simulated])

  const canSend = draft.text.trim().length > 0 && (draft.channel === 'text' || draft.subject.trim().length > 0)
  const send = (scheduled = false) => {
    if (!canSend) return
    onSend({ channel: draft.channel, body: renderMergeFields(draft.text.trim(), context), subject: draft.channel === 'email' ? renderMergeFields(draft.subject.trim(), context) : undefined, scheduled: scheduled || goodTime })
    simulated(scheduled || goodTime ? 'message scheduled locally. Nothing was sent.' : 'message added locally. Nothing was sent.')
  }
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (merge.onKeyDown(e) || tpl.onKeyDown(e)) return
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send() }
  }

  return (
    <div className="space-y-2 border-t border-line bg-surface p-3">
      <div className="flex flex-wrap items-center gap-2">
        {onCall && <button type="button" onClick={onCall} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-success px-3 text-xs font-semibold text-white"><Phone className="size-3.5" aria-hidden />Call</button>}
        <div role="radiogroup" aria-label="Channel" className="inline-flex rounded-lg border border-line p-0.5">
          {(['text', 'email'] as const).map((c) => <button key={c} type="button" role="radio" aria-checked={draft.channel === c} onClick={() => onDraft({ channel: c })} className={cn('rounded-md px-3 py-1 text-xs capitalize', draft.channel === c ? 'bg-brand-strong text-white' : 'text-muted')}>{c}</button>)}
        </div>
        <span className="text-[11px] text-muted">To {contactName} · {draft.channel === 'text' ? phone : email || 'no email'}</span>
      </div>
      <div className="relative space-y-1">
        {draft.channel === 'email' && <input aria-label="Subject" value={draft.subject} onChange={(e) => onDraft({ subject: e.target.value })} placeholder="Subject" className="h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs" />}
        <textarea
          ref={area} aria-label="Message" rows={2} value={draft.text} onChange={(e) => onDraft({ text: e.target.value })} onKeyDown={onKeyDown}
          placeholder={`${draft.channel === 'text' ? 'Text' : 'Email'} ${first}… ("/" for a template, "{" for a value)`}
          className="w-full resize-none rounded-lg border border-line bg-paper p-2.5 text-xs outline-none placeholder:text-muted-2 focus-visible:border-brand"
        />
        {merge.open && <MergeFieldPicker items={merge.items} active={merge.active} onPick={merge.pick} label="Merge fields" />}
        {!merge.open && tpl.open && <MergeFieldPicker items={tpl.items} active={tpl.active} onPick={tpl.pick} label="Templates" />}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Popover>
          <PopoverTrigger className={chip}><Clock className="size-3.5" aria-hidden />Time zone{goodTime && <span className="rounded bg-violet-500/20 px-1 text-violet-300">Scheduled</span>}</PopoverTrigger>
          <PopoverContent align="start" className="w-60 gap-2 border border-line bg-surface p-3 text-xs">
            <p className="text-muted">{contactName}'s local time</p><p className="text-sm font-semibold">{localTime}</p>
            <label className="flex items-center justify-between">Send at a good time<input type="checkbox" role="switch" checked={goodTime} onChange={(e) => setGoodTime(e.target.checked)} className="accent-[var(--brand-strong)]" /></label>
          </PopoverContent>
        </Popover>
        <LineSelector lineId={lineId} onChange={onLineChange} />
        <button type="button" aria-label="Attach (simulated)" onClick={() => simulated('attachments are not supported in the demo.')} className={chip}><Paperclip className="size-3.5" aria-hidden /></button>
        <TemplatePicker templates={templates} onPick={(b) => onDraft({ text: renderMergeFields(b, context) })} />
        <button type="button" aria-label={recording ? 'Recording (simulated)' : 'Dictate (simulated)'} aria-pressed={recording} onClick={() => setRecording(true)} className={cn(chip, recording && 'border-danger text-danger')}><Mic className="size-3.5" aria-hidden />{recording && 'Recording…'}</button>
        <span className="ml-auto inline-flex">
          <button type="button" onClick={() => send()} disabled={!canSend} title={`${isMac ? '⌘' : 'Ctrl'}+Enter`} className="inline-flex h-8 items-center gap-1.5 rounded-l-lg bg-brand-strong px-3 text-xs font-medium text-white disabled:opacity-50"><Send className="size-3.5" aria-hidden />Send</button>
          <Popover>
            <PopoverTrigger aria-label="Send options" className="inline-flex h-8 items-center rounded-r-lg border-l border-white/20 bg-brand-strong px-1.5 text-white"><ChevronDown className="size-3.5" aria-hidden /></PopoverTrigger>
            <PopoverContent align="end" className="w-44 gap-0 border border-line bg-surface p-1">
              <button type="button" disabled={!canSend} onClick={() => send(true)} className="rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5 disabled:opacity-50">Send later</button>
              {/* [INFERRED] "Send and mark done" */}
              <button type="button" disabled={!canSend} onClick={() => send()} className="rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5 disabled:opacity-50">Send and mark done</button>
            </PopoverContent>
          </Popover>
        </span>
      </div>
    </div>
  )
}
