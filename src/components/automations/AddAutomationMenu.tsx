import { useState } from 'react'
import { z } from 'zod'
import { FormField, inputCls } from '@/components/forms/FormField'
import { RecordFormDialog } from '@/components/forms/RecordFormDialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { allStageOptions } from '@/lib/boards'
import { stageAutomationKinds } from '@/mocks/admin'
import { useAutomationsStore } from '@/stores/automations.store'
import { useUiStore } from '@/stores/ui.store'

const schema = z.object({ note: z.string().trim().min(1, 'Describe what it should do') })

export function AddAutomationMenu({ stageId }: { stageId: string }) {
  const upsert = useAutomationsStore((s) => s.upsert)
  const toast = useUiStore((s) => s.showToast)
  const [kind, setKind] = useState<(typeof stageAutomationKinds)[number] | null>(null)
  const [note, setNote] = useState('')
  const [own, setOwn] = useState('')
  const err = schema.safeParse({ note }).success ? undefined : 'Describe what it should do'
  const close = () => { setKind(null); setNote(''); setOwn('') }
  return (
    <>
      <Popover>
        <PopoverTrigger className="rounded-lg border border-dashed border-line px-3 py-1.5 text-xs text-brand hover:bg-ink/5">+ Add automation</PopoverTrigger>
        <PopoverContent align="start" className="max-h-80 w-80 gap-0 overflow-y-auto border border-line bg-surface p-1">
          {stageAutomationKinds.map((k) => <button key={k.kind} type="button" onClick={() => setKind(k)} className="rounded-md px-2 py-1.5 text-left hover:bg-ink/5"><span className="block text-xs font-medium">{k.title}</span><span className="block text-[10.5px] text-muted">{k.hint}</span></button>)}
        </PopoverContent>
      </Popover>
      <RecordFormDialog open={!!kind} onOpenChange={(o) => !o && close()} title={kind?.title ?? ''} description={kind?.hint} submitLabel="Add automation" disabled={!!err}
        onSubmit={() => { if (!kind || err) return; upsert('stageAutomations', { id: `sa_${Date.now()}`, stageId, kind: kind.kind, title: kind.title, effect: kind.kind === 'own' ? `Moves "${own || 'a built-in automation'}" here. ${note}` : note, enabled: true, fired: 0, lastDays: null, config: {} }); toast('Simulated: automation saved locally. Nothing runs in the demo.'); close() }}>
        <FormField label="What should it do?" error={note ? err : undefined}><textarea aria-label="What should it do" rows={3} value={note} onChange={(e) => setNote(e.target.value)} className="w-full resize-none rounded-lg border border-line bg-paper p-2.5 text-xs" /></FormField>
        {kind?.kind === 'own' && <FormField label="Built-in automation"><select aria-label="Built-in automation" value={own} onChange={(e) => setOwn(e.target.value)} className={inputCls}><option value="">Pick one</option>{allStageOptions.slice(0, 5).map((o) => <option key={o.id}>{o.label}</option>)}</select></FormField>}
      </RecordFormDialog>
    </>
  )
}
