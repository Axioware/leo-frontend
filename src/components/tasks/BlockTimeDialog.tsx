import { useState } from 'react'
import { addHours, format } from 'date-fns'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { DEMO_NOW } from '@/mocks/now'
import { useTasksStore } from '@/stores/tasks.store'
import { useUiStore } from '@/stores/ui.store'

const inp = 'h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs'
const local = (d: Date) => format(d, "yyyy-MM-dd'T'HH:mm")

/** [INFERRED] Blocks your own time on the calendar. */
export function BlockTimeDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const add = useTasksStore((s) => s.addAppointment)
  const toast = useUiStore((s) => s.showToast)
  const [f, setF] = useState({ title: '', start: local(addHours(DEMO_NOW, 24)), end: local(addHours(DEMO_NOW, 26)), repeat: 'none' })
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md"><DialogTitle>Block Time</DialogTitle><DialogDescription>Keeps the slot free. Nothing is sent.</DialogDescription>
        <input aria-label="Title" placeholder="What is this time for?" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={inp} />
        <div className="grid grid-cols-2 gap-2"><input type="datetime-local" aria-label="Start" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} className={inp} /><input type="datetime-local" aria-label="End" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} className={inp} /></div>
        <select aria-label="Repeat" value={f.repeat} onChange={(e) => setF({ ...f, repeat: e.target.value })} className={inp}><option value="none">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option></select>
        <div className="flex justify-end gap-2"><button type="button" onClick={() => onOpenChange(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button>
          <button type="button" disabled={!f.title.trim()} onClick={() => { add({ title: `Blocked: ${f.title.trim()}`, leadId: null, start: new Date(f.start).getTime(), end: new Date(f.end).getTime(), source: 'block', kind: 'Blocked', location: '', notes: '', reminderMin: null }); toast('Simulated: time blocked locally.'); onOpenChange(false) }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Block time</button></div>
      </DialogContent>
    </Dialog>
  )
}
