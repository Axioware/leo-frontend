import { useState } from 'react'
import { differenceInCalendarDays, format } from 'date-fns'
import { CalendarClock, FileSignature, Key, Search, ShieldAlert } from 'lucide-react'
import { InfoPopover } from '@/components/management/InfoPopover'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { demoNow } from '@/mocks/now'
import { cn } from '@/lib/utils'
import type { Lead } from '@/types/crm'

function DatePopover({ label, onSave }: { label: string; onSave: (ts: number) => void }) {
  const [v, setV] = useState('')
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="text-[11px] text-brand hover:underline" aria-label={`Set ${label} date`}>Set date</PopoverTrigger>
      <PopoverContent className="w-52 border border-line bg-surface p-3">
        <input type="date" aria-label={`${label} date`} value={v} onChange={(e) => setV(e.target.value)} className="h-9 rounded-lg border border-line bg-paper px-2 text-xs" />
        <button type="button" disabled={!v} onClick={() => { onSave(new Date(`${v}T12:00`).getTime()); setOpen(false) }} className="h-8 rounded-lg bg-brand-strong text-xs font-medium text-white disabled:opacity-50">Save</button>
      </PopoverContent>
    </Popover>
  )
}

const rel = (ts: number) => { const d = differenceInCalendarDays(ts, demoNow()); return d === 0 ? 'today' : d > 0 ? `in ${d} days` : `${-d} days ago` }

export function DealTimeline({ lead, onDate }: { lead: Lead; onDate: (key: 'underContractOn' | 'emdDue' | 'inspectionEnds' | 'closes', ts: number) => void }) {
  const { underContractOn, emdDue, inspectionEnds, closes } = lead.dates
  const steps = [
    { key: 'underContractOn' as const, label: 'Signed', icon: FileSignature, ts: underContractOn },
    { key: 'emdDue' as const, label: 'EMD due', icon: ShieldAlert, ts: emdDue, info: 'When the buyer’s earnest money is due.' },
    { key: 'inspectionEnds' as const, label: 'Inspection', icon: Search, ts: inspectionEnds },
    { key: 'closes' as const, label: 'Close', icon: Key, ts: closes },
  ]
  const progress = underContractOn && closes ? Math.min(100, Math.max(0, ((demoNow() - underContractOn) / (closes - underContractOn)) * 100)) : 0
  return (
    <div className="rounded-xl border border-line bg-paper/40 p-4">
      <div className="mb-3 flex items-center justify-between"><p className="text-eyebrow flex items-center gap-1.5"><CalendarClock className="size-3.5" aria-hidden />Timeline</p>
        {closes && <span className="rounded-full bg-brand/15 px-2.5 py-0.5 text-[11px] font-medium text-brand">Closes {rel(closes)}</span>}</div>
      <div className="relative">
        <div className="absolute top-4 right-6 left-6 h-0.5 bg-line"><div className="h-full bg-brand" style={{ width: `${progress}%` }} /></div>
        <ol className="relative grid grid-cols-4 text-center">
          {steps.map((s) => (
            <li key={s.key} className="flex flex-col items-center gap-1">
              <span className={cn('flex size-8 items-center justify-center rounded-full border bg-surface', s.ts ? 'border-brand text-brand' : 'border-dashed border-amber-500/60 text-amber-400')}><s.icon className="size-4" aria-hidden /></span>
              <span className="text-[11px] font-medium">{s.label}{s.info && <> <InfoPopover text={s.info} label={`About ${s.label}`} /></>}</span>
              {s.ts ? <><span className="text-[10px] text-muted">{format(s.ts, 'MMM d, yyyy')}</span><span className="text-[10px] text-muted-2">{rel(s.ts)}</span></> : <DatePopover label={s.label} onSave={(ts) => onDate(s.key, ts)} />}
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
