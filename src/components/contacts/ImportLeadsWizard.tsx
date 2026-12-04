import { useState } from 'react'
import { ImportStepBodies } from '@/components/contacts/ImportSteps'
import { defaultMapping, IMPORT_DUPES, IMPORT_ROWS, stepNames, type ImportState } from '@/components/contacts/importTypes'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { demoNow } from '@/mocks/now'
import { pipelines } from '@/mocks/crm/pipelines'
import { useCrmStore } from '@/stores/crm.store'
import { useUiStore } from '@/stores/ui.store'
import { acqReps } from '@/mocks/management/people'
import { cn } from '@/lib/utils'

const init = (): ImportState => ({ where: 'file', kind: 'new', hasFile: 'yes', fileName: 'sample-leads.csv', pipelineId: 'active', stageId: 'a-new', vendor: 'None', dates: 'now', reps: 'round', repId: acqReps[0].id, tasks: 'none', mapping: defaultMapping(), dupes: 'skip' })
const FIRST = ['Taylor', 'Jordan', 'Casey', 'Riley', 'Morgan', 'Avery', 'Quinn', 'Rowan', 'Sage', 'Logan', 'Harper', 'Reese']
const LAST = ['Imported', 'Sample', 'Demo']

export function ImportLeadsWizard({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [step, setStep] = useState(0)
  const [s, setS] = useState<ImportState>(init)
  const toast = useUiStore((st) => st.showToast)
  const set = (p: Partial<ImportState>) => setS((x) => ({ ...x, ...p }))
  const close = (o: boolean) => { onOpenChange(o); if (!o) { setStep(0); setS(init()) } }
  const count = IMPORT_ROWS - (s.dupes === 'add' ? 0 : IMPORT_DUPES)
  const finish = () => {
    const { addLead, patchLead } = useCrmStore.getState()
    for (let i = 0; i < count; i++) {
      const assign = s.reps === 'one' ? s.repId : acqReps[i % acqReps.length].id
      const id = addLead({ firstName: FIRST[i % FIRST.length], lastName: LAST[i % LAST.length], phone: `(555) 010-${String(7000 + i).slice(-4)}`, address: `${200 + i} Import Street`, city: 'Springfield', state: 'ST', zip: '00000', vendor: s.vendor, assignTo: assign, asking: 150000 + i * 5000 })
      patchLead(id, (l) => ({ stageId: s.stageId, source: `Import: ${s.fileName}`, createdAt: s.dates === 'spread' ? demoNow() - (i % 30) * 86_400_000 : l.createdAt,
        tasks: s.tasks === 'followup' ? [{ id: `imp_${id}`, text: 'Follow-up call', dueAt: demoNow() + 86_400_000, reminder: 'At the scheduled time', assigneeId: assign, done: false, doneAt: null, sync: false, repeat: null }] : [] }))
    }
    useCrmStore.getState().setHighlight(null)
    toast(`Simulated: ${count} leads added locally.`)
    close(false)
  }
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogTitle>Import leads</DialogTitle><DialogDescription>Step {step + 1} of 9 · everything stays on this device.</DialogDescription>
        <ol aria-label="Steps" className="flex flex-wrap gap-1 text-[10px]">{stepNames.map((n, i) => <li key={n} aria-current={i === step ? 'step' : undefined} className={cn('rounded-full px-2 py-0.5', i === step ? 'bg-brand-strong text-white' : i < step ? 'bg-success/20 text-success' : 'bg-ink/10 text-muted')}>{i + 1} {n}</li>)}</ol>
        {step < 8 ? ImportStepBodies[step]({ s, set }) : (
          <dl className="space-y-1 text-xs">{[['File', s.fileName], ['Board / stage', `${pipelines.find((p) => p.id === s.pipelineId)?.name} · ${pipelines.flatMap((p) => p.stages).find((x) => x.id === s.stageId)?.name}`], ['Vendor', s.vendor], ['Reps', s.reps === 'round' ? 'Round robin' : 'One rep'], ['Tasks', s.tasks === 'none' ? 'None' : 'Follow-up call'], ['Duplicates', s.dupes], ['Leads to add', String(count)]].map(([k, v]) => <div key={k} className="flex justify-between border-b border-line py-1.5"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>)}</dl>
        )}
        <div className="flex justify-between gap-2 pt-1">
          <button type="button" disabled={step === 0} onClick={() => setStep(step - 1)} className="h-9 rounded-lg border border-line px-4 text-xs disabled:opacity-40">Back</button>
          {step < 8 ? <button type="button" onClick={() => setStep(step + 1)} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">Next</button> : <button type="button" onClick={finish} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">Import (simulated)</button>}
        </div>
      </DialogContent>
    </Dialog>
  )
}
