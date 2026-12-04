import { useState } from 'react'
import { format } from 'date-fns'
import { Bold, Check, Italic, Link2, List, ListOrdered, Mic, Pin, Strikethrough, Underline } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { acqReps, dispoReps, personName, teams } from '@/mocks/management/people'
import { messageTemplates } from '@/mocks/crm/templates'
import { useCrmStore } from '@/stores/crm.store'
import { useUiStore } from '@/stores/ui.store'
import { cn } from '@/lib/utils'
import type { Lead } from '@/types/crm'

export function TeamNotes({ lead }: { lead: Lead }) {
  const { addNote, updateNote, deleteNote } = useCrmStore.getState()
  const toast = useUiStore((s) => s.showToast)
  const [text, setText] = useState('')
  const [audience, setAudience] = useState('Everyone')
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const mention = text.match(/@(\w*)$/)
  const pool = [...acqReps, ...dispoReps]
  const sorted = [...lead.notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.at - a.at)
  const tool = 'rounded p-1 text-muted hover:bg-ink/10 hover:text-ink'
  const wrap = (s: string) => setText((t) => `${t}${s}`)
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-orange-500/30 bg-orange-500/5">
        <div className="flex flex-wrap items-center gap-0.5 border-b border-orange-500/20 px-2 py-1">
          {([[Bold, 'Bold', '**'], [Underline, 'Underline', '<u></u>'], [Italic, 'Italic', '_'], [Strikethrough, 'Strikethrough', '~~'], [List, 'Bulleted list', '\n- '], [ListOrdered, 'Numbered list', '\n1. '], [Link2, 'Link', '[text](url)']] as const).map(([Icon, label, s]) => <button key={label} type="button" aria-label={label} onClick={() => wrap(s)} className={tool}><Icon className="size-3.5" /></button>)}
          <button type="button" aria-label="Dictate (simulated)" onClick={() => toast('Dictation is simulated')} className={tool}><Mic className="size-3.5" /></button>
        </div>
        <div className="relative">
          <textarea aria-label="Team note" value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="Team note - @ a teammate or team. The seller never sees this." className="w-full resize-y bg-transparent p-3 text-xs outline-none placeholder:text-orange-200/50" />
          {mention && (
            <div className="absolute bottom-full left-3 z-20 mb-1 w-52 rounded-lg border border-line bg-surface p-1 shadow-lg">
              {[...teams, ...pool.map((p) => p.name)].filter((n) => n.toLowerCase().includes(mention[1].toLowerCase())).slice(0, 6).map((n) => <button key={n} type="button" onClick={() => setText((t) => t.replace(/@\w*$/, `@${n} `))} className="block w-full rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5">@{n}</button>)}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-orange-500/20 px-3 py-2">
          <span className="text-[10px] text-muted">Enter posts · @ a teammate or team</span>
          <select aria-label="Audience" value={audience} onChange={(e) => setAudience(e.target.value)} className="ml-auto h-8 rounded-md border border-line bg-paper px-2 text-xs">{['Everyone', 'Acquisitions', 'Dispositions', 'Managers'].map((a) => <option key={a}>{a}</option>)}</select>
          <Popover><PopoverTrigger className="h-8 rounded-md border border-line px-2 text-xs">Templates</PopoverTrigger><PopoverContent align="end" className="w-56 gap-0 border border-line bg-surface p-1">{messageTemplates.map((t) => <button key={t.id} type="button" onClick={() => setText(t.body)} className="rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5">{t.name}</button>)}</PopoverContent></Popover>
          <button type="button" disabled={!text.trim()} onClick={() => { addNote(lead.id, { text: text.trim(), authorId: 'alex', audience }); setText('') }} className="h-8 rounded-md bg-orange-500 px-3 text-xs font-semibold text-white disabled:opacity-50">Post note</button>
        </div>
      </div>
      <ul className="space-y-2">
        {sorted.length === 0 && <li className="text-xs text-muted">No team notes yet.</li>}
        {sorted.map((n) => (
          <li key={n.id} className={cn('rounded-xl border p-3 text-xs', n.pinned ? 'border-orange-500/50 bg-orange-500/10' : 'border-line bg-surface')}>
            <div className="mb-1 flex items-center gap-2">{n.tag && <span className="rounded bg-violet-500/20 px-1.5 py-0.5 text-[9px] font-bold text-violet-300">{n.tag}</span>}<span className="text-muted">{n.auto ? 'Written automatically' : personName(n.authorId, 'Team')} · {format(n.at, 'M/d/yyyy, h:mm:ss a')}</span>
              <span className="ml-auto flex gap-1"><button type="button" aria-label={n.pinned ? 'Unpin note' : 'Pin note'} onClick={() => updateNote(lead.id, n.id, { pinned: !n.pinned })} className={cn(tool, n.pinned && 'text-orange-400')}><Pin className="size-3.5" /></button>
                <button type="button" aria-label="Mark note handled" onClick={() => toast('Marked handled')} className={tool}><Check className="size-3.5" /></button></span></div>
            {editing === n.id ? <div className="space-y-1"><textarea aria-label="Edit note" value={draft} onChange={(e) => setDraft(e.target.value)} className="w-full rounded-md border border-line bg-paper p-2 text-xs" rows={2} /><button type="button" onClick={() => { updateNote(lead.id, n.id, { text: draft }); setEditing(null) }} className="text-brand">Save</button></div> : <p className="whitespace-pre-wrap">{n.text}</p>}
            <div className="mt-2 flex gap-3 text-[11px]"><button type="button" onClick={() => { setEditing(n.id); setDraft(n.text) }} className="text-brand">Edit</button><button type="button" onClick={() => deleteNote(lead.id, n.id)} className="text-danger">Delete</button></div>
          </li>
        ))}
      </ul>
    </div>
  )
}
