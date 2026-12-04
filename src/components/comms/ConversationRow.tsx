import { Archive, Star, UserRoundPlus, UserRound } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ageOf, previewOf } from '@/lib/inbox'
import { commsUsers, lineBadge, userById } from '@/mocks/comms/lines'
import { cn } from '@/lib/utils'
import type { Thread, TimelineEvent } from '@/types/comms'

interface RowProps {
  thread: Thread
  events: TimelineEvent[]
  selected: boolean
  onSelect: () => void
  onStar: () => void
  onArchive: () => void
  onAssign: (userId: string | null) => void
}

const act = 'rounded p-1 text-muted hover:bg-ink/10 hover:text-ink focus-visible:outline-1 focus-visible:outline-brand'

export function ConversationRow({ thread: t, events, selected, onSelect, onStar, onArchive, onAssign }: RowProps) {
  const initial = t.contactName.replace(/\D/g, '').length > 6 ? null : t.contactName[0]
  const unread = t.unread > 0
  return (
    <li role="option" aria-selected={selected} className={cn('group relative flex min-h-[62px] cursor-pointer items-center gap-3 border-b border-line px-3 py-2 hover:bg-ink/[0.04]', selected && 'bg-surface')} onClick={onSelect}>
      <span className="relative shrink-0">
        <span className="flex size-9 items-center justify-center rounded-full bg-ink/10 text-sm font-semibold">{initial ?? <UserRound className="size-4 text-muted" aria-hidden />}</span>
        <span aria-hidden className="absolute -right-1 -bottom-1 rounded-full bg-violet-600 px-1 text-[8px] font-bold text-white ring-2 ring-paper">{lineBadge(t.lineId)}</span>
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className={cn('truncate text-[13px]', unread ? 'font-bold' : 'font-semibold')}>{t.contactName}</span>
          {!t.isSaved && <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">Not saved</span>}
          {t.starred && <Star className="size-3 shrink-0 fill-amber-400 text-amber-400" aria-label="Pinned" />}
          <span className="ml-auto shrink-0 text-[10px] text-muted">{ageOf(t.lastEventAt)}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <p className={cn('truncate text-[11.5px]', unread ? 'text-ink' : 'text-muted')}>{previewOf(events)}</p>
          {unread && <span aria-label={`${t.unread} unread`} className="ml-auto size-2 shrink-0 rounded-full bg-brand" />}
        </div>
      </div>
      <div className="absolute top-1 right-2 hidden items-center gap-0.5 rounded-md bg-surface p-0.5 shadow group-hover:flex group-focus-within:flex" onClick={(e) => e.stopPropagation()}>
        <button type="button" aria-label={t.starred ? 'Unpin conversation' : 'Pin conversation'} aria-pressed={t.starred} onClick={onStar} className={act}><Star className={cn('size-3.5', t.starred && 'fill-amber-400 text-amber-400')} /></button>
        <Popover>
          <PopoverTrigger aria-label="Assign conversation" className={act}><UserRoundPlus className="size-3.5" /></PopoverTrigger>
          <PopoverContent align="end" className="w-48 gap-0 border border-line bg-surface p-1">
            {commsUsers.map((u) => <button key={u.id} type="button" onClick={() => onAssign(u.id)} className={cn('rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5', t.assigneeId === u.id && 'bg-brand/10')}>{u.name}</button>)}
            <button type="button" onClick={() => onAssign(null)} className="rounded-md px-2 py-1.5 text-left text-xs text-muted hover:bg-ink/5">Unassign ({userById(t.assigneeId)?.name ?? 'none'})</button>
          </PopoverContent>
        </Popover>
        <button type="button" aria-label="Archive conversation" onClick={onArchive} className={act}><Archive className="size-3.5" /></button>
      </div>
    </li>
  )
}
