import { useState } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight, MapPin, Plus } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Avatar } from '@/components/crm/Avatar'
import { StagePicker } from '@/components/crm/StagePicker'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { leadFullAddress } from '@/lib/crm'
import { leadsInPipeline } from '@/lib/crm-filters'
import { leadTagOptions } from '@/mocks/crm/pipelines'
import { pipelineOfStage, stagesForColumn } from '@/mocks/crm/pipelines'
import { vendors } from '@/mocks/management/channels'
import { useCrmStore } from '@/stores/crm.store'
import { useLeadNav } from '@/stores/leadNav.store'
import { useUiStore } from '@/stores/ui.store'
import type { Lead } from '@/types/crm'

const sourceBadge = 'rounded bg-ink/10 px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase text-muted'

export function LeadHeader({ lead }: { lead: Lead }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const leads = useCrmStore((s) => s.leads)
  const { updateField, addTag, removeTag } = useCrmStore.getState()
  const cycle = useLeadNav((s) => s.cycleStage)
  const toast = useUiStore((s) => s.showToast)
  const [tagText, setTagText] = useState('')
  const pipe = pipelineOfStage(lead.stageId)
  const list = (pipe ? leadsInPipeline(leads, pipe) : leads).filter((l) => (cycle ? stagesForColumn(cycle).includes(l.stageId) : true)).sort((a, b) => b.createdAt - a.createdAt)
  const idx = list.findIndex((l) => l.id === lead.id)
  const go = (n: number) => { const t = list[idx + n]; if (t) navigate(`/leads/${t.id}?${params.toString()}`, { replace: true }) }
  const back = () => (window.history.length > 1 ? navigate(-1) : navigate('/pipeline'))
  const iconBtn = 'flex size-9 items-center justify-center rounded-lg border border-line bg-surface text-[#a7a7af] hover:bg-ink/10 hover:text-white disabled:opacity-40 focus-visible:outline-1 focus-visible:outline-brand'
  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center gap-3 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur sm:px-6">
      <button type="button" aria-label="Back" onClick={back} className={iconBtn}><ArrowLeft className="size-4" aria-hidden /></button>
      <Avatar name={lead.name} size={40} />
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-lg font-semibold">{lead.name}</h1>
        <button type="button" onClick={() => { void navigator.clipboard?.writeText(leadFullAddress(lead)); toast('Address copied') }} className="flex max-w-full items-center gap-1 text-xs text-muted hover:text-ink"><MapPin className="size-3 shrink-0" aria-hidden /><span className="truncate">{leadFullAddress(lead)}</span></button>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <span className={sourceBadge}>{lead.source}</span>
          <select aria-label="Vendor" value={lead.vendor} onChange={(e) => updateField(lead.id, 'vendor', e.target.value)} className="h-6 rounded-md border border-line bg-paper px-1.5 text-[10px]"><option>None</option>{vendors.map((v) => <option key={v.name}>{v.name}</option>)}</select>
          {lead.tags.map((t) => <button key={t} type="button" onClick={() => removeTag(lead.id, t)} aria-label={`Remove tag ${t}`} className="rounded bg-brand/15 px-1.5 py-0.5 text-[10px] text-brand">{t} ×</button>)}
          <Popover>
            <PopoverTrigger className="inline-flex items-center gap-1 rounded-md border border-dashed border-line px-1.5 py-0.5 text-[10px] text-muted hover:text-ink"><Plus className="size-3" aria-hidden />Tag</PopoverTrigger>
            <PopoverContent align="start" className="w-52 gap-1 border border-line bg-surface p-2">
              {leadTagOptions.map((t) => <button key={t} type="button" onClick={() => (lead.tags.includes(t) ? removeTag(lead.id, t) : addTag(lead.id, t))} className="flex justify-between rounded-md px-2 py-1.5 text-xs hover:bg-ink/5">{t}{lead.tags.includes(t) && <span className="text-brand">✓</span>}</button>)}
              <input aria-label="New tag" value={tagText} onChange={(e) => setTagText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && tagText.trim()) { addTag(lead.id, tagText.trim()); setTagText('') } }} placeholder="New tag, Enter" className="h-8 rounded-md border border-line bg-paper px-2 text-xs" />
            </PopoverContent>
          </Popover>
        </div>
      </div>
      <div className="flex flex-col items-end gap-1">
        <span className="text-[11px] text-muted">{idx + 1} of {list.length.toLocaleString()}</span>
        <div className="flex items-center gap-1.5">
          <button type="button" aria-label="Previous lead" disabled={idx <= 0} onClick={() => go(-1)} className={iconBtn}><ChevronLeft className="size-4" aria-hidden /></button>
          <StagePicker lead={lead} />
          <button type="button" aria-label="Next lead" disabled={idx < 0 || idx >= list.length - 1} onClick={() => go(1)} className={iconBtn}><ChevronRight className="size-4" aria-hidden /></button>
        </div>
      </div>
    </header>
  )
}
