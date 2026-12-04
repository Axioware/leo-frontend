import { addDays, format, isSameDay, startOfWeek } from 'date-fns'
import { Calendar } from 'lucide-react'
import { Link } from 'react-router-dom'
import { HeaderIconButton } from '@/components/layout/HeaderIconButton'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { DEMO_NOW } from '@/mocks/now'

export function CalendarPopover() {
  const start = startOfWeek(DEMO_NOW)
  return (
    <Popover>
      <PopoverTrigger render={<HeaderIconButton label="Calendar" icon={Calendar} />} />
      <PopoverContent align="end" className="w-72 border border-line bg-surface p-4 text-xs">
        <p className="text-eyebrow mb-2">{format(DEMO_NOW, 'MMMM yyyy')}</p>
        <div className="grid grid-cols-7 gap-1 text-center">{Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((d) => (
          <span key={d.toISOString()} className={`rounded-md py-1.5 ${isSameDay(d, DEMO_NOW) ? 'bg-brand-strong text-white' : 'text-muted'}`}><span className="block text-[9px] uppercase">{format(d, 'EEE')}</span>{format(d, 'd')}</span>
        ))}</div>
        <Link to="/tasks" className="mt-3 block text-brand hover:underline">Open the Tasks calendar</Link>
      </PopoverContent>
    </Popover>
  )
}
