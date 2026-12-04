import { useState } from 'react'
import { Filter } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { leadTagOptions, allStages } from '@/mocks/crm/pipelines'
import { useContactsStore } from '@/stores/contacts.store'
import type { SavedContactFilter } from '@/types/records'

export type QuickFilters = SavedContactFilter['criteria']
const sel = 'h-8 w-full rounded-md border border-line bg-paper px-2 text-xs'
const statuses = [...new Set(allStages.map((s) => s.name))]

export function SavedFiltersMenu({ value, onChange }: { value: QuickFilters; onChange: (v: QuickFilters) => void }) {
  const saved = useContactsStore((s) => s.savedFilters)
  const saveFilter = useContactsStore((s) => s.saveFilter)
  const [dlg, setDlg] = useState(false)
  const [name, setName] = useState('')
  const [shared, setShared] = useState(false)
  const count = Object.values(value).filter(Boolean).length
  return (
    <>
      <Popover>
        <PopoverTrigger className="inline-flex h-9 items-center gap-1.5 rounded-full border border-dashed border-line bg-surface px-3 text-xs hover:bg-ink/10" aria-label="Filter by"><Filter className="size-3.5" aria-hidden />Filter by{count > 0 && <span className="rounded-full bg-brand/20 px-1.5 text-[10px] text-brand">{count}</span>}</PopoverTrigger>
        <PopoverContent align="start" className="w-72 gap-1 border border-line bg-surface p-2">
          <p className="text-eyebrow px-1 py-1">My filters</p>
          {saved.map((f) => <button key={f.id} type="button" onClick={() => onChange(f.criteria)} className="flex items-center justify-between rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5">{f.name}{f.shared && <span className="rounded bg-ink/10 px-1.5 text-[9px] text-muted">Shared with the team</span>}</button>)}
          <button type="button" onClick={() => setDlg(true)} className="rounded-md px-2 py-1.5 text-left text-xs text-brand hover:bg-ink/5">+ New filter</button>
          <p className="text-eyebrow px-1 pt-2">Quick filters</p>
          <select aria-label="Status" className={sel} value={value.status ?? ''} onChange={(e) => onChange({ ...value, status: e.target.value || undefined })}><option value="">Any status / stage</option>{statuses.map((s) => <option key={s}>{s}</option>)}</select>
          <select aria-label="Tag" className={sel} value={value.tag ?? ''} onChange={(e) => onChange({ ...value, tag: e.target.value || undefined })}><option value="">Any tag</option>{leadTagOptions.map((t) => <option key={t}>{t}</option>)}</select>
          <select aria-label="Team member" className={sel} value={value.team ?? ''} onChange={(e) => onChange({ ...value, team: e.target.value || undefined })}><option value="">Any team member</option>{['alex', 'jordan', 'priya', 'marcus', 'riley'].map((t) => <option key={t} value={t}>{t}</option>)}</select>
          <button type="button" onClick={() => onChange({})} className="rounded-md px-2 py-1.5 text-left text-xs text-muted hover:bg-ink/5">Clear</button>
        </PopoverContent>
      </Popover>
      <Dialog open={dlg} onOpenChange={setDlg}><DialogContent className="sm:max-w-sm"><DialogTitle>Save this filter</DialogTitle><DialogDescription>Saves the quick filters currently applied.</DialogDescription>
        <input aria-label="Filter name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Filter name" className="h-9 rounded-lg border border-line bg-paper px-3 text-xs" />
        <label className="flex items-center justify-between text-xs">Share with the team<input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} className="accent-[var(--brand-strong)]" /></label>
        <div className="flex justify-end gap-2"><button type="button" onClick={() => setDlg(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button><button type="button" disabled={!name.trim()} onClick={() => { saveFilter(name.trim(), shared, value); setName(''); setDlg(false) }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Save filter</button></div></DialogContent></Dialog>
    </>
  )
}
