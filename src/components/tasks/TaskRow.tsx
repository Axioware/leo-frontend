import { useState } from 'react'
import { Bot, Calendar, CheckSquare, Flag, Home, Mail, MessageSquare, Phone, Repeat, User } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SnoozeChips } from '@/components/tasks/SnoozeChips'
import { bucketOf, dueChip } from '@/lib/tasks'
import { personName } from '@/mocks/management/people'
import { useCrmStore } from '@/stores/crm.store'
import { cn } from '@/lib/utils'
import type { TaskRecord } from '@/types/records'

const icons = { task: CheckSquare, call: Phone, text: MessageSquare, email: Mail, appointment: Calendar, automation: Bot } as const
const tone = { danger: 'text-danger', amber: 'text-amber-400', muted: 'text-muted' } as const

interface Props { task: TaskRecord; onComplete: (t: TaskRecord) => void; onOpen: (t: TaskRecord) => void; onSnooze: (t: TaskRecord, ms: number, text: string) => void }

export function TaskRow({ task: t, onComplete, onOpen, onSnooze }: Props) {
  const lead = useCrmStore((s) => (t.leadId ? s.leads.find((l) => l.id === t.leadId) : undefined))
  const [leaving, setLeaving] = useState(false)
  const Icon = icons[t.type]
  const chip = dueChip(t)
  const overdue = bucketOf(t) === 'overdue'
  return (
    <li className={cn('group flex items-start gap-3 border-b border-line px-3 py-2.5', t.done && 'opacity-60')}>
      <input type="checkbox" aria-label={`Complete ${t.title}`} checked={t.done || leaving} onChange={() => { if (t.done) onComplete(t); else { setLeaving(true); window.setTimeout(() => { onComplete(t); setLeaving(false) }, 220) } }} className="mt-1 size-4 rounded-full accent-[var(--brand-strong)]" />
      <Icon className={cn('mt-1 size-3.5 shrink-0', t.type === 'automation' ? 'text-violet-400' : 'text-muted')} aria-hidden />
      <div className="min-w-0 flex-1">
        <button type="button" onClick={() => onOpen(t)} className={cn('block max-w-full truncate text-left text-[13px] hover:underline', t.bold ? 'font-bold' : 'font-semibold', t.italic && 'italic', t.underline && 'underline', (t.done || leaving) && 'line-through')}>{t.title}</button>
        <p className="flex flex-wrap items-center gap-x-3 text-[11px] text-muted">
          {lead && <Link to={`/leads/${lead.id}`} className="inline-flex items-center gap-1 text-brand hover:underline"><Home className="size-3" aria-hidden />{lead.name}</Link>}
          {t.source === 'automation' && <span>Added by Atlas Bot through the API</span>}
          {t.repeat && <span className="inline-flex items-center gap-1"><Repeat className="size-3" aria-hidden />Repeats every {t.repeat.every} {t.repeat.unit}{t.repeat.every > 1 ? 's' : ''}</span>}
          {t.priority === 'high' && <span className="inline-flex items-center gap-1 text-danger"><Flag className="size-3" aria-hidden />High</span>}
        </p>
      </div>
      <span className={cn('shrink-0 text-[11px]', tone[chip.tone])}>{chip.text}</span>
      <span className="hidden shrink-0 items-center gap-1 text-[11px] text-muted sm:inline-flex"><User className="size-3" aria-hidden />{personName(t.assigneeId).split(' ')[0]}</span>
      {!t.done && <span className={cn('shrink-0', overdue ? '' : 'hidden group-hover:block group-focus-within:block')}><SnoozeChips label={t.title} onSnooze={(ms, text) => onSnooze(t, ms, text)} /></span>}
    </li>
  )
}
