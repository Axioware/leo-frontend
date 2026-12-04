import { ChevronDown } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

export type Source = 'user' | 'bot' | 'task' | 'calendar'
const opts: { id: Source; label: string; desc: string }[] = [
  { id: 'user', label: 'User created', desc: 'Appointments a teammate booked' }, { id: 'bot', label: 'Bot created', desc: 'Appointments the bot booked over text' },
  { id: 'task', label: 'Tasks', desc: 'Follow-ups, at the time they are due' }, { id: 'calendar', label: 'My calendar', desc: 'Your Google, Outlook or iCloud events. Teammates never see them.' },
]

export function CalendarSourceFilter({ value, onChange }: { value: Source[]; onChange: (v: Source[]) => void }) {
  const label = value.length === 4 ? 'All' : value.length === 0 ? 'Nothing' : [value.includes('user') && 'User', value.includes('bot') && 'Bot', value.includes('task') && 'Tasks', value.includes('calendar') && 'Calendar'].filter(Boolean).join(' + ')
  return (
    <Popover>
      <PopoverTrigger className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10" aria-label="What the calendar shows">Show: {label}<ChevronDown className="size-3" aria-hidden /></PopoverTrigger>
      <PopoverContent align="start" className="w-72 gap-0 border border-line bg-surface p-2">
        <p className="text-eyebrow px-2 py-1">What the calendar shows</p>
        {opts.map((o) => <label key={o.id} className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 hover:bg-ink/5"><input type="checkbox" checked={value.includes(o.id)} onChange={() => onChange(value.includes(o.id) ? value.filter((v) => v !== o.id) : [...value, o.id])} className="mt-0.5 accent-[var(--brand-strong)]" /><span><span className="block text-xs font-medium">{o.label}</span><span className="block text-[10px] text-muted">{o.desc}</span></span></label>)}
      </PopoverContent>
    </Popover>
  )
}
