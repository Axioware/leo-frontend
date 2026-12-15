import { roleLabel } from '@/lib/roleLabel'
import { useState } from 'react'
import { ChevronRight, Filter } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { commsUsers } from '@/mocks/comms/lines'
import { defaultThreadFilters, useCommsStore } from '@/stores/comms.store'
import { cn } from '@/lib/utils'
import type { SavedThreadFilter, ThreadFilterState, ThreadSide } from '@/types/comms'

const sides: { id: ThreadSide; label: string }[] = [{ id: 'acquisitions', label: 'Sales threads' }, { id: 'dispositions', label: 'Operations threads' }, { id: 'blast', label: 'Buyer Blast' }]
const createdOpts = [['any', 'Any time'], ['today', 'Today'], ['7d', 'Last 7 days'], ['30d', 'Last 30 days']] as const
const roles = ['acquisitions', 'dispositions', 'underwriter', 'tc', 'manager']

export function activeFilterChips(f: ThreadFilterState, saved: SavedThreadFilter[]): { key: keyof ThreadFilterState; label: string }[] {
  const out: { key: keyof ThreadFilterState; label: string }[] = []
  if (f.side !== 'acquisitions') out.push({ key: 'side', label: sides.find((s) => s.id === f.side)!.label })
  if (f.rep) out.push({ key: 'rep', label: `Rep: ${commsUsers.find((u) => u.id === f.rep)?.name}` })
  if (f.team) out.push({ key: 'team', label: `Team: ${f.team}` })
  if (f.role) out.push({ key: 'role', label: `Role: ${roleLabel(f.role)}` })
  if (f.created !== 'any') out.push({ key: 'created', label: `Created: ${createdOpts.find((c) => c[0] === f.created)?.[1]}` })
  if (f.savedId) out.push({ key: 'savedId', label: saved.find((s) => s.id === f.savedId)?.name ?? 'Saved filter' })
  return out
}

function SubRow({ label, value, options, onPick }: { label: string; value: string; options: [string | null, string][]; onPick: (v: string | null) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs hover:bg-ink/5">{label}<span className="flex items-center gap-1 text-muted">{value}<ChevronRight className={cn('size-3 transition-transform', open && 'rotate-90')} aria-hidden /></span></button>
      {open && <div className="ml-3 border-l border-line pl-2">{options.map(([v, l]) => <button key={l} type="button" onClick={() => { onPick(v); setOpen(false) }} className="block w-full rounded-md px-2 py-1 text-left text-xs hover:bg-ink/5">{l}</button>)}</div>}
    </div>
  )
}

export function InboxFilterPopover() {
  const filters = useCommsStore((s) => s.filters)
  const saved = useCommsStore((s) => s.savedFilters)
  const { setFilters, saveFilter } = useCommsStore.getState()
  const [dlg, setDlg] = useState(false)
  const [name, setName] = useState('')
  const [shared, setShared] = useState(false)
  const [crit, setCrit] = useState<{ rep: string; temp: string; role: string }>({ rep: '', temp: '', role: '' })
  const count = activeFilterChips(filters, saved).length
  const userOpts: [string | null, string][] = [[null, 'Anyone'], ...commsUsers.map((u): [string, string] => [u.id, u.name])]
  return (
    <>
      <Popover>
        <PopoverTrigger className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs hover:bg-ink/10" aria-label="Filters"><Filter className="size-3.5" aria-hidden />Filters{count > 0 && <span className="rounded-full bg-brand/20 px-1.5 text-[10px] text-brand">{count}</span>}</PopoverTrigger>
        <PopoverContent align="start" className="max-h-[70vh] w-72 gap-0 overflow-y-auto border border-line bg-surface p-2">
          <p className="text-eyebrow px-2 py-1">Which side</p>
          {sides.map((s) => <button key={s.id} type="button" role="radio" aria-checked={filters.side === s.id} onClick={() => setFilters({ side: s.id })} className={cn('flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs hover:bg-ink/5', filters.side === s.id && 'bg-brand/10')}>{s.label}{filters.side === s.id && <span className="text-brand">✓</span>}</button>)}
          <p className="text-eyebrow px-2 pt-2 pb-1">People</p>
          <SubRow label="Rep" value={commsUsers.find((u) => u.id === filters.rep)?.name ?? 'Anyone'} options={userOpts} onPick={(v) => setFilters({ rep: v })} />
          <SubRow label="Team / manager" value={filters.team ?? 'Any'} options={[[null, 'Any'], ['Team A', 'Team A'], ['Team B', 'Team B']]} onPick={(v) => setFilters({ team: v })} />
          <SubRow label="Role" value={filters.role ? roleLabel(filters.role) : 'Any'} options={[[null, 'Any'], ...roles.map((r): [string, string] => [r, roleLabel(r)])]} onPick={(v) => setFilters({ role: v })} />
          <p className="text-eyebrow px-2 pt-2 pb-1">Date</p>
          <SubRow label="Date lead created" value={createdOpts.find((c) => c[0] === filters.created)![1]} options={createdOpts.map(([v, l]): [string, string] => [v, l])} onPick={(v) => setFilters({ created: (v ?? 'any') as ThreadFilterState['created'] })} />
          <p className="text-eyebrow px-2 pt-2 pb-1">My filters</p>
          {saved.map((s) => (
            <button key={s.id} type="button" aria-pressed={filters.savedId === s.id} onClick={() => setFilters({ savedId: filters.savedId === s.id ? null : s.id })} className={cn('flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-ink/5', filters.savedId === s.id && 'bg-brand/10')}>
              {s.name}{s.shared && <span className="rounded bg-ink/10 px-1.5 text-[9px] text-muted">Shared</span>}
            </button>
          ))}
          <button type="button" onClick={() => setDlg(true)} className="rounded-md px-2 py-1.5 text-left text-xs text-brand hover:bg-ink/5">+ New filter</button>
          <p className="px-2 pt-2 text-[10px] leading-snug text-muted-2">Saved filters match a thread's lead, so threads with no lead are left out.</p>
          <button type="button" onClick={() => setFilters(defaultThreadFilters)} className="mt-1 rounded-md px-2 py-1.5 text-left text-xs text-muted hover:bg-ink/5">Reset all</button>
        </PopoverContent>
      </Popover>
      <Dialog open={dlg} onOpenChange={setDlg}>
        <DialogContent className="sm:max-w-sm">
          <DialogTitle>New filter</DialogTitle><DialogDescription>Saved to this browser only.</DialogDescription>
          <input aria-label="Filter name" placeholder="Filter name" value={name} onChange={(e) => setName(e.target.value)} className="h-9 rounded-lg border border-line bg-paper px-3 text-xs" />
          <select aria-label="Rep" value={crit.rep} onChange={(e) => setCrit({ ...crit, rep: e.target.value })} className="h-9 rounded-lg border border-line bg-paper px-2 text-xs"><option value="">Any rep</option>{commsUsers.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
          <select aria-label="Temperature" value={crit.temp} onChange={(e) => setCrit({ ...crit, temp: e.target.value })} className="h-9 rounded-lg border border-line bg-paper px-2 text-xs"><option value="">Any temperature</option><option value="hot">Hot</option><option value="normal">Normal</option><option value="dead">Dead</option></select>
          <select aria-label="Role" value={crit.role} onChange={(e) => setCrit({ ...crit, role: e.target.value })} className="h-9 rounded-lg border border-line bg-paper px-2 text-xs"><option value="">Any role</option>{roles.map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}</select>
          <label className="flex items-center justify-between text-xs">Share with the team<input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} className="accent-[var(--brand-strong)]" /></label>
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setDlg(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button>
            <button type="button" disabled={!name.trim()} onClick={() => { saveFilter(name.trim(), shared, { rep: crit.rep || null, role: crit.role || null, temperature: (crit.temp || undefined) as 'hot' | undefined }); setName(''); setDlg(false) }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Save filter</button></div>
        </DialogContent>
      </Dialog>
    </>
  )
}
