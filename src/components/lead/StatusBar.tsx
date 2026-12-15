import { Bot, Droplet, Flame, Thermometer } from 'lucide-react'
import { AssignSlot } from '@/components/crm/AssignSlot'
import { StagePicker } from '@/components/crm/StagePicker'
import { Card } from '@/components/ui-shared/Card'
import { useCrmStore } from '@/stores/crm.store'
import { cn } from '@/lib/utils'
import type { Lead, Temperature } from '@/types/crm'

export function StatusBar({ lead }: { lead: Lead }) {
  const { setTemperature, toggleBot, setOwner } = useCrmStore.getState()
  const temps: { v: Exclude<Temperature, null>; icon: typeof Flame; cls: string; label: string }[] = [
    { v: 'hot', icon: Flame, cls: 'text-orange-400 bg-orange-500/15', label: 'Hot' }, { v: 'warm', icon: Thermometer, cls: 'text-amber-300 bg-amber-500/15', label: 'Warm' }, { v: 'cold', icon: Droplet, cls: 'text-blue-300 bg-blue-500/15', label: 'Cold' },
  ]
  return (
    <Card className="flex items-center gap-4 overflow-x-auto p-3">
      <StagePicker lead={lead} variant="status" />
      <div className="flex shrink-0 items-center gap-1" role="group" aria-label="Temperature">
        {temps.map((t) => (
          <button key={t.v} type="button" aria-label={`${t.label}${lead.temperature === t.v ? ' (selected)' : ''}`} aria-pressed={lead.temperature === t.v} onClick={() => setTemperature(lead.id, lead.temperature === t.v ? null : t.v)} className={cn('flex size-8 items-center justify-center rounded-lg border border-line', lead.temperature === t.v ? t.cls : 'text-muted hover:text-ink')}><t.icon className="size-4" aria-hidden /></button>
        ))}
        {/* UNVERIFIED: the reference's middle icon looked like a bot; temperature (hot/warm/cold) and bot-on are stored as separate toggles here. */}
        <button type="button" aria-label="Bot" aria-pressed={lead.botOn} onClick={() => toggleBot(lead.id)} className={cn('ml-1 flex size-8 items-center justify-center rounded-lg border border-line', lead.botOn ? 'bg-brand/15 text-brand' : 'text-muted hover:text-ink')}><Bot className="size-4" aria-hidden /></button>
      </div>
      <div className="flex shrink-0 items-center gap-1 border-l border-line pl-3">
        {([['acq', 'SALES'], ['dispo', 'OPERATIONS'], ['tc', 'TC'], ['underwriter', 'Underwriter'], ['manager', 'Manager']] as const).map(([r, l]) => <AssignSlot key={r} role={r} label={l} personId={lead.ownerIds[r]} onAssign={(role, id) => setOwner(lead.id, role, id)} />)}
      </div>
    </Card>
  )
}
