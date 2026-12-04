import { Bot, Calendar, CheckSquare, MessageSquare, Phone } from 'lucide-react'
import type { KeyboardEvent } from 'react'
import { Avatar } from '@/components/crm/Avatar'
import { firstName, inPipeline, inStage, lastTouch, leadAddress, leadPhone, nextTask, scheduledClose, taskDueText } from '@/lib/crm'
import { formatMoney } from '@/lib/format'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'
import type { Lead, Task } from '@/types/crm'

const glow = {
  hot: 'shadow-[0_0_14px_-2px_rgba(249,115,22,0.55)] border-orange-500/50',
  warm: 'shadow-[0_0_12px_-3px_rgba(245,158,11,0.45)] border-amber-500/40',
  cold: 'shadow-[0_0_12px_-3px_rgba(59,130,246,0.45)] border-blue-500/40',
} as const

interface LeadCardProps {
  lead: Lead
  fields: string[]
  board: 'acq' | 'dispo'
  onOpen: (lead: Lead) => void
  onTask: (lead: Lead, task: Task) => void
  onClearOpen: (lead: Lead) => void
  highlight?: boolean
  dragging?: boolean
  /** When false the card is not focusable itself (a wrapper, e.g. the sortable item, owns focus and keyboard). */
  focusable?: boolean
}

export function LeadCard({ lead, fields, board, onOpen, onTask, onClearOpen, highlight, dragging, focusable = true }: LeadCardProps) {
  const on = (f: string) => fields.includes(f)
  const task = nextTask(lead)
  const address = leadAddress(lead)
  const money = board === 'dispo' ? lead.money.contractPrice ?? lead.money.asking : lead.money.lastOffer ?? lead.money.asking
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); onOpen(lead) } }

  return (
    <div
      {...(focusable ? { role: 'button', tabIndex: 0, onKeyDown: onKey, 'aria-label': `${address ?? 'No address yet'}, ${lead.name}` } : {})}
      onClick={() => onOpen(lead)}
      className={cn(
        'group/card overflow-hidden rounded-lg border border-line bg-surface text-left transition-all hover:-translate-y-px hover:shadow-lg focus-visible:outline-1 focus-visible:outline-brand',
        on('temperature') && lead.temperature && glow[lead.temperature], highlight && 'ring-2 ring-brand', dragging && 'cursor-grabbing opacity-90', !dragging && 'cursor-pointer',
      )}
    >
      {on('afterHours') && lead.afterHours && (
        <div className="bg-violet-500/15 px-2.5 py-1 text-[9px] font-bold tracking-widest text-violet-300 uppercase">After hours · {lead.afterHours}</div>
      )}
      <div className="space-y-1.5 px-2.5 py-3">
        <h3 className="line-clamp-2 text-[13px] leading-tight font-semibold">{address ?? <span className="text-muted">No address yet</span>}</h3>
        {(on('sellerName') || on('phone')) && (
          <p className="truncate text-[11px] text-muted">
            {on('sellerName') && lead.name}{on('sellerName') && on('phone') && leadPhone(lead) && ' · '}{on('phone') && leadPhone(lead)}
          </p>
        )}
        {on('listingTags') && lead.listingTags.length > 0 && (
          <div className="flex flex-wrap gap-1">{lead.listingTags.map((t) => <span key={t} className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">{t}</span>)}</div>
        )}
        {on('moneyLine') && (
          <p className="flex items-center gap-2 text-xs font-semibold text-success">
            {money != null && formatMoney(money)}
            {on('dealTypeLabel') && board === 'dispo' && lead.dealType && <span className="font-medium text-muted">{lead.dealType}</span>}
          </p>
        )}
        {on('scheduledClose') && lead.dates.closes && (
          <p className="flex items-center gap-1.5 text-[11px] text-brand"><Calendar className="size-3" aria-hidden /> Scheduled Close {scheduledClose(lead.dates.closes)}</p>
        )}
        {on('nextTask') && task && (
          <p className="flex items-start gap-1.5 text-[11px]">
            <CheckSquare className="mt-0.5 size-3 shrink-0 text-danger" aria-hidden />
            <button type="button" onClick={(e) => { e.stopPropagation(); onTask(lead, task) }} onPointerDown={(e) => e.stopPropagation()} className="min-w-0 text-left hover:underline">
              <span className="line-clamp-1">{task.text}</span>
              <span className={taskDueText(task).overdue ? 'text-danger' : 'text-muted'}> · {taskDueText(task).text}</span>
            </button>
          </p>
        )}
        {on('activity') && (
          <p className="flex items-center gap-2 text-[11px] text-muted">
            <Phone className="size-3" aria-hidden />{lead.calls}<MessageSquare className="size-3" aria-hidden />{lead.texts}<span>· {lastTouch(lead)}</span>
            {on('botCampaign') && lead.botOn && <Bot className="ml-auto size-3.5 text-brand" aria-label="Bot on" />}
            {on('open') && lead.open && (
              <button type="button" onClick={(e) => { e.stopPropagation(); onClearOpen(lead) }} onPointerDown={(e) => e.stopPropagation()} className="rounded bg-danger px-1.5 py-0.5 text-[9px] font-bold text-white">Open</button>
            )}
          </p>
        )}
        {on('tags') && lead.tags.length > 0 && <div className="flex flex-wrap gap-1">{lead.tags.map((t) => <span key={t} className="rounded bg-ink/10 px-1.5 py-0.5 text-[9px] text-muted">{t}</span>)}</div>}
        {on('dealReason') && lead.reason && <p className="text-[10px] text-muted">{lead.reason}</p>}
        <div className="space-y-1 border-t border-line pt-2 text-[10px] text-muted-2">
          {on('created') && <p>Created {format(lead.createdAt, 'MMM d')} · {inPipeline(lead)} in pipeline</p>}
          {(on('cameFrom') || on('vendor')) && <p className="truncate">{on('cameFrom') && lead.source}{on('cameFrom') && on('vendor') && ' · '}{on('vendor') && lead.vendor}</p>}
          <div className="flex items-center justify-between pt-0.5">
            {on('people') ? (
              <span className="flex -space-x-1.5">
                <Avatar id={lead.ownerIds.acq} size={20} className="ring-2 ring-surface" />
                {board === 'dispo' && <Avatar id={lead.ownerIds.dispo} size={20} className="ring-2 ring-surface" />}
              </span>
            ) : <span />}
            {on('timeInColumn') && <span>In stage {inStage(lead)}</span>}
          </div>
        </div>
      </div>
    </div>
  )
}
export { firstName }
