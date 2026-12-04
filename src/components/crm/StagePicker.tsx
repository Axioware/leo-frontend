import { useState } from 'react'
import { Archive, ChevronDown, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { leadsInPipeline } from '@/lib/crm-filters'
import { formatAge } from '@/lib/format'
import { pipelineOfStage, pipelines, stageById, stagesForColumn } from '@/mocks/crm/pipelines'
import { demoNow } from '@/mocks/now'
import { useCrmStore } from '@/stores/crm.store'
import { useLeadNav } from '@/stores/leadNav.store'
import { useUiStore } from '@/stores/ui.store'
import { cn } from '@/lib/utils'
import type { Lead } from '@/types/crm'

export function StagePicker({ lead, variant = 'header' }: { lead: Lead; variant?: 'header' | 'status' }) {
  const leads = useCrmStore((s) => s.leads)
  const { moveLead, archiveLead, deleteLead } = useCrmStore.getState()
  const cycle = useLeadNav((s) => s.cycleStage)
  const setCycle = useLeadNav((s) => s.setCycleStage)
  const toast = useUiStore((s) => s.showToast)
  const navigate = useNavigate()
  const stage = stageById(lead.stageId)
  const pipe = pipelineOfStage(lead.stageId)
  const [pick, setPick] = useState(pipe?.id ?? 'active')
  const [confirm, setConfirm] = useState(false)
  const shown = pipelines.find((p) => p.id === pick) ?? pipelines[0]
  const cyclePipe = pipe ?? pipelines[0]

  return (
    <>
      <Popover>
        <PopoverTrigger
          aria-label="Change stage"
          className={cn('flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-left hover:bg-ink/10 focus-visible:outline-1 focus-visible:outline-brand', variant === 'status' && 'bg-paper/40')}
        >
          <span><span className="block text-[9px] font-bold tracking-widest uppercase" style={{ color: stage?.color }}>{pipe?.name}</span><span className="block text-xs font-semibold">{stage?.name}</span></span>
          {variant === 'status' && <span className="text-[11px] text-muted">· {formatAge(demoNow() - lead.stageEnteredAt)}</span>}
          <ChevronDown className="size-3.5 text-muted" aria-hidden />
        </PopoverTrigger>
        <PopoverContent align="end" className="max-h-[75vh] w-[min(280px,94vw)] gap-1 overflow-y-auto border border-line bg-surface p-2">
          <p className="text-eyebrow px-2 py-1">Pipeline</p>
          {pipelines.map((p) => (
            <button key={p.id} type="button" onClick={() => setPick(p.id)} aria-pressed={pick === p.id} className={cn('flex items-center justify-between rounded-md px-2 py-1.5 text-xs hover:bg-ink/5', pick === p.id && 'bg-brand/10', p.id === 'deals' && 'text-success')}>
              {p.name}<span className="text-muted">{leadsInPipeline(leads, p).length}</span>
            </button>
          ))}
          <p className="text-eyebrow px-2 pt-2">Move to · {shown.name}</p>
          {shown.stages.map((s) => (
            <button key={s.id} type="button" onClick={() => { moveLead(lead.id, s.id); toast(`Moved to ${s.name}`) }} className={cn('flex items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-ink/5', lead.stageId === s.id && 'font-semibold')}>
              <span className="size-2 rounded-full" style={{ background: s.color }} />{s.name}
            </button>
          ))}
          <p className="text-eyebrow px-2 pt-2">Cycle through</p>
          <button type="button" onClick={() => setCycle(null)} aria-pressed={cycle === null} className={cn('flex justify-between rounded-md px-2 py-1.5 text-xs hover:bg-ink/5', cycle === null && 'bg-brand/10')}>All columns<span className="text-muted">{leadsInPipeline(leads, cyclePipe).length}</span></button>
          {cyclePipe.stages.map((s) => (
            <button key={s.id} type="button" onClick={() => setCycle(s.id)} aria-pressed={cycle === s.id} className={cn('flex justify-between rounded-md px-2 py-1.5 text-xs hover:bg-ink/5', cycle === s.id && 'bg-brand/10')}>{s.name}<span className="text-muted">{leads.filter((l) => !l.archived && stagesForColumn(s.id).includes(l.stageId)).length}</span></button>
          ))}
          <div className="mt-2 border-t border-line pt-2">
            <button type="button" onClick={() => { archiveLead(lead.id); toast(lead.archived ? 'Lead restored' : 'Lead archived') }} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-ink/5"><Archive className="size-3.5" aria-hidden />{lead.archived ? 'Restore this deal' : 'Archive this deal'}</button>
            <button type="button" onClick={() => setConfirm(true)} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-danger hover:bg-danger/10"><Trash2 className="size-3.5" aria-hidden />Delete this lead</button>
          </div>
        </PopoverContent>
      </Popover>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="sm:max-w-sm">
          <DialogTitle>Delete this lead?</DialogTitle><DialogDescription>{lead.name} will be removed from the demo data. You can restore it with Reset demo data.</DialogDescription>
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setConfirm(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button>
            <button type="button" onClick={() => { deleteLead(lead.id); setConfirm(false); toast('Lead deleted'); navigate('/pipeline') }} className="h-9 rounded-lg bg-danger px-4 text-xs font-medium text-white">Delete lead</button></div>
        </DialogContent>
      </Dialog>
    </>
  )
}
