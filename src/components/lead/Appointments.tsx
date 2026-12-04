import { useState } from 'react'
import { format } from 'date-fns'
import { CalendarPlus } from 'lucide-react'
import { toLocalInput } from '@/components/crm/TaskDialog'
import { Card } from '@/components/ui-shared/Card'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { demoNow } from '@/mocks/now'
import { useCrmStore } from '@/stores/crm.store'
import type { Lead } from '@/types/crm'

export function Appointments({ lead }: { lead: Lead }) {
  const { addAppointment, cancelAppointment } = useCrmStore.getState()
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ at: toLocalInput(demoNow() + 2 * 86_400_000), duration: 30, location: '', notes: '', cal: true })
  const appts = lead.appointments.filter((a) => a.status === 'booked')
  const inp = 'h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs'
  return (
    <div className="space-y-4">
      <button type="button" onClick={() => setOpen(true)} className="flex w-full items-center gap-3 rounded-xl border border-success/40 bg-success/10 p-4 text-left hover:bg-success/15">
        <CalendarPlus className="size-5 text-success" aria-hidden /><span><span className="block text-sm font-semibold">Seller appointment</span><span className="block text-xs text-muted">Emails a calendar invite to the seller</span></span>
      </button>
      <p className="text-[11px] text-muted">Blocking your own time? Add it under the Tasks tab and tick 'sync to my calendar'.</p>
      {appts.length === 0 ? <div className="rounded-xl border border-dashed border-line p-8 text-center text-xs text-muted">Nothing booked yet.</div> : (
        <ul className="space-y-2">{appts.map((a) => <Card key={a.id} className="flex items-center gap-3 p-3 text-xs"><span className="flex-1"><b>{format(a.at, 'EEE, MMM d · h:mm a')}</b> · {a.durationMin} min{a.location && ` · ${a.location}`}{a.notes && <span className="block text-muted">{a.notes}</span>}</span><button type="button" onClick={() => cancelAppointment(lead.id, a.id)} className="text-danger">Cancel</button></Card>)}</ul>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md"><DialogTitle>Seller appointment</DialogTitle><DialogDescription>Demo: no invite is sent.</DialogDescription>
          <label className="space-y-1 text-xs"><span className="text-eyebrow">Date & time</span><input type="datetime-local" value={f.at} onChange={(e) => setF({ ...f, at: e.target.value })} className={inp} /></label>
          <label className="space-y-1 text-xs"><span className="text-eyebrow">Duration (minutes)</span><input type="number" min={5} value={f.duration} onChange={(e) => setF({ ...f, duration: Number(e.target.value) })} className={inp} /></label>
          <input aria-label="Location or phone" placeholder="Location / phone" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} className={inp} />
          <textarea aria-label="Notes" placeholder="Notes" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} rows={2} className="w-full rounded-lg border border-line bg-paper p-2 text-xs" />
          <label className="flex items-center justify-between text-xs">Add to my calendar<input type="checkbox" role="switch" checked={f.cal} onChange={(e) => setF({ ...f, cal: e.target.checked })} className="accent-[var(--brand-strong)]" /></label>
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setOpen(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button>
            <button type="button" onClick={() => { addAppointment(lead.id, { at: new Date(f.at).getTime(), durationMin: f.duration, location: f.location, notes: f.notes }); setOpen(false) }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">Schedule</button></div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
