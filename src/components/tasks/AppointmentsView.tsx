import { useMemo, useState } from 'react'
import { format, isSameDay } from 'date-fns'
import { CalendarClock } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BlockTimeDialog } from '@/components/tasks/BlockTimeDialog'
import { CalendarSourceFilter, type Source } from '@/components/tasks/CalendarSourceFilter'
import { NewAppointmentDialog } from '@/components/tasks/NewAppointmentDialog'
import { CalendarToolbar } from '@/components/calendar/CalendarToolbar'
import { MonthGrid } from '@/components/calendar/MonthGrid'
import { WeekGrid } from '@/components/calendar/WeekGrid'
import { toneCls } from '@/components/calendar/CalendarEventPill'
import { useCalendarRange, type CalendarEvent } from '@/components/calendar/useCalendarRange'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { taskEvent } from '@/lib/tasks'
import { useTasksStore } from '@/stores/tasks.store'
import { useUiStore } from '@/stores/ui.store'
import type { AppointmentRecord } from '@/types/records'
import { cn } from '@/lib/utils'

const toneOf = (a: AppointmentRecord): CalendarEvent['tone'] => (a.source === 'user' ? 'user' : a.source === 'bot' ? 'bot' : a.source === 'calendar' ? 'calendar' : 'block')

export function AppointmentsView({ onNewTask }: { onNewTask: () => void }) {
  const appts = useTasksStore((s) => s.appointments)
  const tasks = useTasksStore((s) => s.tasks)
  const { cancelAppointment } = useTasksStore.getState()
  const toast = useUiStore((s) => s.showToast)
  const small = useMediaQuery('(max-width: 767px)')
  const cal = useCalendarRange(small ? 'list' : 'week')
  const [sources, setSources] = useState<Source[]>(['user', 'bot', 'calendar'])
  const [newOpen, setNewOpen] = useState(false)
  const [blockOpen, setBlockOpen] = useState(false)
  const [detail, setDetail] = useState<AppointmentRecord | null>(null)
  const [cancel, setCancel] = useState(false)

  const events = useMemo<CalendarEvent[]>(() => {
    const a = appts.filter((x) => !x.cancelled && (x.source === 'block' || sources.includes(x.source))).map((x): CalendarEvent => ({ id: x.id, title: x.title, start: x.start, end: x.end, tone: toneOf(x), icon: 'appointment', meta: x.reminderMin != null ? 'reminder' : undefined }))
    const t = sources.includes('task') ? tasks.filter((x) => !x.done && x.dueAt != null).map(taskEvent) : []
    return [...a, ...t].sort((p, q) => p.start - q.start)
  }, [appts, tasks, sources])
  const open = (e: CalendarEvent) => { const a = appts.find((x) => x.id === e.id); if (a) setDetail(a) }
  const upcoming = events.filter((e) => e.start >= cal.rangeStart.getTime() - 86_400_000 * 7).slice(0, 40)
  const btn = 'h-9 rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10'
  const inRange = events.filter((e) => e.start >= cal.rangeStart.getTime() && e.start < cal.rangeEnd.getTime())

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3"><CalendarToolbar cal={cal} />
        <span className="ml-auto flex flex-wrap gap-2"><button type="button" onClick={() => setBlockOpen(true)} className={btn}>Block Time</button><button type="button" onClick={() => setNewOpen(true)} className={cn(btn, 'bg-brand-strong text-white hover:bg-brand-strong/90')}>New Appointment</button><button type="button" onClick={onNewTask} className={btn}>New Task</button></span></div>
      <CalendarSourceFilter value={sources} onChange={setSources} />
      {cal.view === 'week' && <WeekGrid days={cal.days} events={events} onOpen={open} />}
      {cal.view === 'month' && <MonthGrid days={cal.days} anchor={cal.anchor} events={events} onOpen={open} />}
      {cal.view === 'list' && (
        <ul className="space-y-2">{upcoming.map((e, i) => (
          <li key={e.id}>{(i === 0 || !isSameDay(upcoming[i - 1].start, e.start)) && <p className="text-eyebrow mt-2 mb-1">{format(e.start, 'EEEE, MMM d')}</p>}
            <button type="button" onClick={() => open(e)} className={cn('flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left text-xs', toneCls[e.tone])}><span className="w-16 shrink-0 tabular-nums">{format(e.start, 'h:mm a')}</span><span className="truncate">{e.title}</span></button></li>
        ))}</ul>
      )}
      {cal.view !== 'list' && inRange.length === 0 && <p className="text-center text-xs text-muted">Nothing booked this {cal.view === 'month' ? 'month' : 'week'}.</p>}
      <NewAppointmentDialog open={newOpen} onOpenChange={setNewOpen} /><BlockTimeDialog open={blockOpen} onOpenChange={setBlockOpen} />
      <Dialog open={!!detail} onOpenChange={(o) => { if (!o) { setDetail(null); setCancel(false) } }}>
        <DialogContent className="sm:max-w-sm">{detail && <>
          <DialogTitle className="flex items-center gap-2"><CalendarClock className="size-4 text-brand" aria-hidden />{detail.title}</DialogTitle>
          <DialogDescription>{format(detail.start, 'EEE, MMM d · h:mm a')} – {format(detail.end, 'h:mm a')} PT</DialogDescription>
          <p className="text-xs text-muted">{detail.kind}{detail.location && ` · ${detail.location}`}</p>
          <div className="flex flex-wrap gap-2">{detail.leadId && <Link to={`/leads/${detail.leadId}`} className="rounded-lg border border-brand/60 px-3 py-1.5 text-xs text-brand">Open lead →</Link>}
            <button type="button" onClick={() => toast('Simulated: reschedule is not available in the demo.')} className="rounded-lg border border-line px-3 py-1.5 text-xs">Reschedule</button>
            {!cancel ? <button type="button" onClick={() => setCancel(true)} className="rounded-lg border border-danger/50 px-3 py-1.5 text-xs text-danger">Cancel</button> : <button type="button" onClick={() => { cancelAppointment(detail.id); toast('Simulated: appointment cancelled locally. No notice was sent.'); setDetail(null); setCancel(false) }} className="rounded-lg bg-danger px-3 py-1.5 text-xs text-white">Confirm cancel</button>}</div></>}
        </DialogContent>
      </Dialog>
    </div>
  )
}
