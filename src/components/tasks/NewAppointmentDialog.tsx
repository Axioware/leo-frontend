import { useState } from 'react'
import { addHours, format } from 'date-fns'
import { DealStep } from '@/components/contracts/WizardSteps'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { DEMO_NOW } from '@/mocks/now'
import { useCrmStore } from '@/stores/crm.store'
import { useTasksStore } from '@/stores/tasks.store'
import { useUiStore } from '@/stores/ui.store'

const inp = 'h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs'
const local = (d: Date) => format(d, "yyyy-MM-dd'T'HH:mm")
const kinds = ['Phone call', 'Property walkthrough', 'Offer presentation']

export function NewAppointmentDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const leads = useCrmStore((s) => s.leads)
  const add = useTasksStore((s) => s.addAppointment)
  const toast = useUiStore((s) => s.showToast)
  const [step, setStep] = useState(0)
  const [query, setQuery] = useState('')
  const [leadId, setLeadId] = useState<string | null>(null)
  const [f, setF] = useState({ start: local(addHours(DEMO_NOW, 26)), end: local(addHours(DEMO_NOW, 27)), kind: kinds[0], location: '', notes: '', reminder: '', attendees: '' })
  const lead = leads.find((l) => l.id === leadId)
  const close = (o: boolean) => { onOpenChange(o); if (!o) { setStep(0); setQuery(''); setLeadId(null) } }
  const save = () => {
    add({ title: `${f.kind}: ${lead?.name ?? ''}`, leadId, start: new Date(f.start).getTime(), end: new Date(f.end).getTime(), source: 'user', kind: f.kind, location: f.location, notes: f.notes, reminderMin: f.reminder ? Number(f.reminder) : null })
    toast('Simulated: appointment saved locally. No invite was sent.'); close(false)
  }
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogTitle>New Appointment</DialogTitle><DialogDescription>{step === 0 ? 'Which deal is it for?' : `For ${lead?.name ?? ''}. No invite is sent.`}</DialogDescription>
        {step === 0 ? <DealStep leads={leads} query={query} onQuery={setQuery} leadId={leadId} onPick={setLeadId} /> : (
          <div className="space-y-2">
            {/* [INFERRED] details step */}
            <div className="grid grid-cols-2 gap-2"><input type="datetime-local" aria-label="Start" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} className={inp} /><input type="datetime-local" aria-label="End" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} className={inp} /></div>
            <select aria-label="Type" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })} className={inp}>{kinds.map((k) => <option key={k}>{k}</option>)}</select>
            <input aria-label="Location" placeholder="Location or notes" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} className={inp} />
            <input aria-label="Attendees" placeholder="Attendees" value={f.attendees} onChange={(e) => setF({ ...f, attendees: e.target.value })} className={inp} />
            <select aria-label="Reminder" value={f.reminder} onChange={(e) => setF({ ...f, reminder: e.target.value })} className={inp}><option value="">No reminder</option><option value="15">15 min before</option><option value="60">1 hour before</option><option value="1440">1 day before</option></select>
          </div>
        )}
        <div className="flex justify-end gap-2"><button type="button" onClick={() => (step ? setStep(0) : close(false))} className="h-9 rounded-lg border border-line px-4 text-xs">{step ? 'Back' : 'Cancel'}</button>
          {step === 0 ? <button type="button" disabled={!leadId} onClick={() => setStep(1)} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Next</button> : <button type="button" onClick={save} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">Save appointment</button>}</div>
      </DialogContent>
    </Dialog>
  )
}
