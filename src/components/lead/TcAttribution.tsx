import { format } from 'date-fns'
import { ClipboardCheck, Target } from 'lucide-react'
import { CollapsibleCard } from '@/components/lead/CollapsibleCard'
import { ProgressBar } from '@/components/management/ProgressBar'
import { Avatar } from '@/components/crm/Avatar'
import { personName } from '@/mocks/management/people'
import { useCrmStore } from '@/stores/crm.store'
import { cn } from '@/lib/utils'
import type { Lead } from '@/types/crm'

/** INFERRED: the reference sample had no TC, so this checklist layout was not observed. */
export function TcChecklistCard({ lead }: { lead: Lead }) {
  const toggle = useCrmStore((s) => s.toggleTc)
  const done = lead.tcChecklist.filter((i) => i.done).length
  const next = lead.tcChecklist.find((i) => !i.done)
  return (
    <CollapsibleCard title="TC checklist" icon={ClipboardCheck} subtitle={`${done} of ${lead.tcChecklist.length} done`}>
      <ProgressBar value={done} max={lead.tcChecklist.length} label="TC checklist progress" barClassName="bg-success" />
      <ul className="mt-3 space-y-1">
        {lead.tcChecklist.map((i) => (
          <li key={i.id} className={cn('flex items-center gap-3 rounded-md px-2 py-1.5 text-xs', next?.id === i.id && 'bg-brand/10 ring-1 ring-brand/40')}>
            <input type="checkbox" checked={i.done} onChange={() => toggle(lead.id, i.id)} aria-label={i.label} className="size-3.5 accent-[var(--brand-strong)]" />
            <span className={cn('flex-1', i.done && 'text-muted line-through')}>{i.label}</span>
            <span className="text-[10px] text-muted">{format(i.dueAt, 'MMM d')}</span><Avatar id={i.assigneeId} size={18} /><span className="sr-only">{personName(i.assigneeId)}</span>
          </li>
        ))}
      </ul>
    </CollapsibleCard>
  )
}

export function AttributionCard({ lead }: { lead: Lead }) {
  const a = lead.attribution
  return (
    <CollapsibleCard title="Attribution" icon={Target} badge="Admin only" defaultOpen={false}>
      {a ? (
        <dl className="text-xs">{([['UTM source', a.source], ['Campaign', a.campaign], ['Ad group', a.adGroup], ['Term', a.term], ['Landing page', a.landing]] as const).map(([k, v]) => <div key={k} className="flex justify-between border-b border-line py-1.5"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>)}</dl>
      ) : <p className="text-xs text-muted">No click data, this lead didn't arrive through a tracked web form.</p>}
    </CollapsibleCard>
  )
}
