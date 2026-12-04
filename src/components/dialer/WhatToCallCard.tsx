import { useState } from 'react'
import { Target } from 'lucide-react'
import { CardShell, FormRow, selectCls } from '@/components/dialer/FormRow'
import { ListEditorDialog } from '@/components/dialer/ListEditorDialog'
import { useDialerPreview } from '@/components/dialer/useDialerPreview'
import { MultiSelectPopover } from '@/components/management/MultiSelectPopover'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { leadTagOptions, pipelines } from '@/mocks/crm/pipelines'
import { acqReps } from '@/mocks/management/people'
import { useDialerStore } from '@/stores/dialer.store'
import { cn } from '@/lib/utils'
import type { DialOrder } from '@/types/comms'

const neverDialTags = ['Do not call', 'Wrong number', 'Litigator']
const boards = pipelines.filter((p) => p.board === 'acq')

export function WhatToCallCard() {
  const config = useDialerStore((s) => s.config)
  const lists = useDialerStore((s) => s.lists)
  const { setConfig, loadList } = useDialerStore.getState()
  const preview = useDialerPreview()
  const [saveOpen, setSaveOpen] = useState(false)
  const [scriptOpen, setScriptOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const stages = boards.find((b) => b.id === config.board)?.stages ?? []
  const toggleStage = (id: string) => setConfig({ stages: config.stages.includes(id) ? config.stages.filter((s) => s !== id) : [...config.stages, id] })
  const opts = (arr: string[]) => [{ options: arr.map((x) => ({ id: x, label: x })) }]

  return (
    <CardShell icon={Target} title="What to call">
      <FormRow label="List">
        <select aria-label="List" className={selectCls} value={config.listId ?? ''} onChange={(e) => (e.target.value ? loadList(e.target.value) : setConfig({ listId: null }))}>
          {lists.length === 0 ? <option value="">No saved lists yet</option> : <><option value="">None (build one below)</option>{lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</>}
        </select>
      </FormRow>
      <FormRow label="Board">
        <select aria-label="Board" className={selectCls} value={config.board ?? ''} onChange={(e) => setConfig({ board: e.target.value || null, stages: [] })}>
          <option value="">Pick a board</option>{boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </FormRow>
      <FormRow label="Stages">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Stages">
          {stages.map((s) => (
            <button key={s.id} type="button" aria-pressed={config.stages.includes(s.id)} onClick={() => toggleStage(s.id)} className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px]', config.stages.includes(s.id) ? 'border-brand/60 bg-brand/15 text-brand' : 'border-line hover:bg-ink/5')}>
              {s.name}<span className="rounded-full bg-ink/10 px-1.5 text-[10px]">{preview.stageCounts[s.id] ?? 0}</span>
            </button>
          ))}
          {!config.board && <span className="text-xs text-muted">Pick a board first.</span>}
        </div>
      </FormRow>
      <FormRow label="Filters">
        <div className="flex flex-wrap gap-2">
          <MultiSelectPopover label="Tags" anyText="Any tag" value={config.tags} onChange={(tags) => setConfig({ tags })} groups={opts(leadTagOptions)} />
          <MultiSelectPopover label="Source" anyText="Any source" value={config.sources} onChange={(sources) => setConfig({ sources })} groups={opts(['Manual', 'Web form', 'Call', 'Text'])} />
          <MultiSelectPopover label="Assigned rep" anyText="Any rep" value={config.reps} onChange={(reps) => setConfig({ reps })} groups={[{ options: acqReps.map((r) => ({ id: r.id, label: r.name })) }]} />
          <select aria-label="Last contact" className="h-9 rounded-full border border-line bg-surface px-3 text-xs" value={config.lastContact} onChange={(e) => setConfig({ lastContact: e.target.value as typeof config.lastContact })}>
            <option value="any">Last contact: any</option><option value="7d">Not in 7 days</option><option value="30d">Not in 30 days</option><option value="never">Never contacted</option>
          </select>
        </div>
      </FormRow>
      <FormRow label="Never dial tags">
        {/* [INFERRED] read-only workspace setting */}
        <div className="flex flex-wrap items-center gap-1.5">{neverDialTags.map((t) => <span key={t} className="rounded-full bg-danger/15 px-2 py-0.5 text-[10px] text-danger">{t}</span>)}<button type="button" onClick={() => undefined} className="ml-1 text-[11px] text-brand hover:underline">Change in Settings</button></div>
      </FormRow>
      <FormRow label="Order">
        <select aria-label="Order" className={selectCls} value={config.order} onChange={(e) => setConfig({ order: e.target.value as DialOrder })}>
          <option value="board">Board order</option><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="random">Random</option>
        </select>
      </FormRow>
      <FormRow label="Call script">
        {config.script ? <p className="text-xs"><span className="line-clamp-2 text-muted">{config.script}</span><button type="button" onClick={() => { setDraft(config.script); setScriptOpen(true) }} className="text-brand hover:underline">Edit</button></p>
          : <p className="flex items-center gap-3 text-xs text-muted">No call script yet.<button type="button" onClick={() => { setDraft(''); setScriptOpen(true) }} className="rounded-lg border border-line px-3 py-1 text-foreground hover:bg-ink/10">Add</button></p>}
      </FormRow>
      <FormRow label="">
        <div className="flex items-center justify-between text-xs text-muted">{config.listId ? 'Saved as a list' : 'Not saved as a list yet'}<button type="button" onClick={() => setSaveOpen(true)} className="rounded-lg border border-line px-3 py-1.5 text-foreground hover:bg-ink/10">Save as new list</button></div>
      </FormRow>
      <ListEditorDialog open={saveOpen} onOpenChange={setSaveOpen} />
      <Dialog open={scriptOpen} onOpenChange={setScriptOpen}>
        <DialogContent className="sm:max-w-md"><DialogTitle>Call script</DialogTitle><DialogDescription>Shown to you during a simulated session.</DialogDescription>
          <textarea aria-label="Call script" rows={6} value={draft} onChange={(e) => setDraft(e.target.value)} className="w-full rounded-lg border border-line bg-paper p-2.5 text-xs" placeholder="Hi, this is … with Atlas Homes…" />
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setScriptOpen(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button><button type="button" onClick={() => { setConfig({ script: draft.trim() }); setScriptOpen(false) }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">Save script</button></div></DialogContent>
      </Dialog>
    </CardShell>
  )
}
