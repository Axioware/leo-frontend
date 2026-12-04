import { Pin } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { lineById, lines } from '@/mocks/comms/lines'
import { cn } from '@/lib/utils'

/** Purple chip that shows the line a message goes out on and lets the user pick another. */
export function LineSelector({ lineId, onChange }: { lineId: string; onChange: (id: string) => void }) {
  const line = lineById(lineId)
  return (
    <Popover>
      <PopoverTrigger aria-label="Choose the sending line" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-violet-500/50 bg-violet-500/10 px-2.5 text-[11px] text-violet-200 hover:bg-violet-500/20 focus-visible:outline-1 focus-visible:outline-brand">
        <Pin className="size-3.5" aria-hidden />{line.number} · {line.label}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 gap-0 border border-line bg-surface p-1">
        {lines.map((l) => (
          <button key={l.id} type="button" onClick={() => onChange(l.id)} aria-pressed={l.id === lineId} className={cn('flex flex-col rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5', l.id === lineId && 'bg-violet-500/10')}>
            <span>{l.label}</span><span className="text-[10px] text-muted">{l.number}</span>
          </button>
        ))}
      </PopoverContent>
    </Popover>
  )
}
