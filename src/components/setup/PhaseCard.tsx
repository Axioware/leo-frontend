import { Check } from 'lucide-react'
import { StatusPill } from '@/components/admin/StatusPill'
import { Card } from '@/components/ui-shared/Card'
import { phaseDescriptions } from '@/mocks/admin'

export function PhaseCard({ phase, name, done, total }: { phase: number; name: string; done: number; total: number }) {
  const complete = done === total
  return (
    <Card className="space-y-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className={`flex size-7 items-center justify-center rounded-full text-xs font-bold ${complete ? 'bg-success text-white' : 'bg-ink/10'}`}>{complete ? <Check className="size-4" aria-label="Done" /> : phase}</span><h3 className="flex-1 text-sm font-semibold">{name}</h3><StatusPill status={complete ? 'Done' : 'In progress'} /></div>
      <p className="text-xs text-muted">{phaseDescriptions[phase - 1]}</p><p className="text-[11px] tabular-nums">{done} of {total} done</p>
    </Card>
  )
}
