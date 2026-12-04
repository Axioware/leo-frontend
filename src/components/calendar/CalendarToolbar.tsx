import { ChevronLeft, ChevronRight } from 'lucide-react'
import { SegmentedControl } from '@/components/ui-shared/SegmentedControl'
import type { CalendarRange, CalendarView } from '@/components/calendar/useCalendarRange'

export function CalendarToolbar({ cal, showList = true }: { cal: CalendarRange; showList?: boolean }) {
  const opts: { value: CalendarView; label: string }[] = [...(showList ? [{ value: 'list' as const, label: 'List' }] : []), { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]
  return (
    <div className="flex flex-wrap items-center gap-3">
      <SegmentedControl<CalendarView> label="Calendar view" value={cal.view} onChange={cal.setView} options={opts} />
      {cal.view !== 'list' && (
        <>
          <span className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface p-0.5">
            <button type="button" aria-label={cal.view === 'month' ? 'Previous month' : 'Previous week'} onClick={cal.prev} className="rounded p-1.5 hover:bg-ink/10"><ChevronLeft className="size-3.5" /></button>
            <button type="button" onClick={cal.today} className="px-2 text-xs">{cal.view === 'month' ? 'This month' : 'This week'}</button>
            <button type="button" aria-label={cal.view === 'month' ? 'Next month' : 'Next week'} onClick={cal.next} className="rounded p-1.5 hover:bg-ink/10"><ChevronRight className="size-3.5" /></button>
          </span>
          <span className="text-sm font-medium">{cal.label}</span><span className="text-[11px] text-muted">times in PT</span>
        </>
      )}
    </div>
  )
}
