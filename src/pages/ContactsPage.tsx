import { tabScrollRef } from '@/lib/tabScroll'
import { useMemo, useState } from 'react'
import { Archive, Plus, Upload, Users, X } from 'lucide-react'
import { CreatedFilter } from '@/components/crm/BoardControls'
import { ColumnPicker } from '@/components/data-table/ColumnPicker'
import { BulkActionBar } from '@/components/data-table/BulkActionBar'
import { DataTable } from '@/components/data-table/DataTable'
import { EmptyState } from '@/components/data-table/EmptyState'
import { TableToolbar } from '@/components/data-table/TableToolbar'
import { useTableState } from '@/components/data-table/useTableState'
import { buildContactColumns, contactSortValue, defaultContactColumns } from '@/components/contacts/contactColumns'
import { ContactDetailPanel } from '@/components/contacts/ContactDetailPanel'
import { ImportLeadsWizard } from '@/components/contacts/ImportLeadsWizard'
import { NewContactDialog } from '@/components/contacts/NewContactDialog'
import { SavedFiltersMenu, type QuickFilters } from '@/components/contacts/SavedFiltersMenu'
import { SimulatedBadge } from '@/components/comms/SimulatedBadge'
import { MultiSelectPopover } from '@/components/management/MultiSelectPopover'
import { PageBand } from '@/components/page/PageBand'
import { PageBody } from '@/components/page/PageBody'
import { PageContainer } from '@/components/page/PageContainer'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { extraToRow, leadToRow, type ContactRow } from '@/lib/contacts'
import { resolveRangeValue, type RangePreset } from '@/lib/date-ranges'
import { allStages, pipelines } from '@/mocks/crm/pipelines'
import { people } from '@/mocks/management/people'
import { useContactsStore } from '@/stores/contacts.store'
import { useCrmStore } from '@/stores/crm.store'
import { useUiStore } from '@/stores/ui.store'
import type { BoardFilters } from '@/types/crm'
import { cn } from '@/lib/utils'

const chip = 'inline-flex h-9 items-center gap-1.5 rounded-full border border-dashed border-line bg-surface px-3 text-xs hover:bg-ink/10'
const stages = [...new Set(allStages.map((s) => s.name))]

export default function ContactsPage() {
  const leads = useCrmStore((s) => s.leads)
  const { overrides, extras, lists, savedFilters } = useContactsStore()
  const { patch, patchMany, saveList } = useContactsStore.getState()
  const toast = useUiStore((s) => s.showToast)
  const [tab, setTab] = useState<'deals' | 'nodeal'>('deals')
  const [archived, setArchived] = useState(false)
  const [search, setSearch] = useState('')
  const [quick, setQuick] = useState<QuickFilters>({})
  const [board, setBoard] = useState('')
  const [owners, setOwners] = useState<string[]>([])
  const [imports, setImports] = useState<string[]>([])
  const [created, setCreated] = useState<BoardFilters['created']>(null)
  const [detail, setDetail] = useState<string | null>(null)
  const [newOpen, setNewOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const columns = useMemo(() => buildContactColumns(patch), [patch])
  const table = useTableState<ContactRow>({ storageKey: 'atlas.contacts.columns', defaultVisible: defaultContactColumns, sortValue: contactSortValue })

  const all = useMemo(() => [...leads.map((l) => leadToRow(l, overrides[l.id])), ...extras.map((x) => extraToRow(x, overrides[x.id]))], [leads, extras, overrides])
  const live = all.filter((r) => !r.archived)
  const counts = { deals: live.filter((r) => r.hasDeal).length, nodeal: live.filter((r) => !r.hasDeal).length }
  const importBatches = [...new Set(all.map((r) => r.source).filter((s) => s.startsWith('Import')))]
  const range = created ? resolveRangeValue({ preset: created.preset as RangePreset, from: created.from, to: created.to }) : null

  const rows = useMemo(() => table.sortRows(all.filter((r) => {
    if ((tab === 'deals') !== r.hasDeal || r.archived !== archived) return false
    const q = search.trim().toLowerCase()
    if (q && !`${r.name} ${r.address} ${r.phone} ${r.email}`.toLowerCase().includes(q)) return false
    if (quick.status && r.status !== quick.status) return false
    if (quick.tag && !r.tags.includes(quick.tag)) return false
    if (quick.team && !r.team.includes(quick.team)) return false
    if (board && r.pipelineId !== board) return false
    if (owners.length && !r.team.some((t) => owners.includes(t))) return false
    if (imports.length && !imports.includes(r.source)) return false
    if (range && (r.created < range.start.getTime() || r.created > range.end.getTime())) return false
    return true
  })), [all, tab, archived, search, quick, board, owners, imports, range, table])

  const detailRow = all.find((r) => r.id === detail) ?? null
  const ids = [...table.selected]
  const activeChips = [
    ...Object.entries(quick).filter(([, v]) => v).map(([k, v]) => ({ k, label: `${k}: ${v}`, clear: () => setQuick((q) => ({ ...q, [k]: undefined })) })),
    ...(board ? [{ k: 'board', label: `Board: ${pipelines.find((p) => p.id === board)?.name}`, clear: () => setBoard('') }] : []),
    ...(created ? [{ k: 'created', label: 'Date created', clear: () => setCreated(null) }] : []),
  ]
  const [tagText, setTagText] = useState('')

  return (
    <PageContainer>
      <PageBand compact icon={Users} title="Seller Contacts" subtitle={`${counts.deals} deals · ${counts.nodeal} no deal yet`} tabs={
          <div ref={tabScrollRef} role="tablist" aria-label="Contacts sections" className="flex gap-1">
            {([['deals', 'Deals'], ['nodeal', 'No Deal Yet']] as const).map(([id, l]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn('inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium', tab === id ? 'bg-brand-strong text-white' : 'text-muted hover:text-ink')}>{l}<span className="rounded-full bg-white/15 px-1.5 text-[10px]">{counts[id]}</span></button>)}
          </div>
        } actions={
        <><SimulatedBadge /><button type="button" onClick={() => setImportOpen(true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-brand/60 px-3 text-xs text-brand hover:bg-brand/10"><Upload className="size-3.5" aria-hidden />Import leads</button></>
      } />
      <PageBody>
        <div className="flex flex-wrap items-center gap-2">
          <span className="ml-auto flex items-center gap-2">
            <button type="button" aria-pressed={archived} onClick={() => setArchived((a) => !a)} className={cn('inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs', archived ? 'border-brand bg-brand/10 text-brand' : 'border-line bg-surface')}><Archive className="size-3.5" aria-hidden />Archived</button>
            <button type="button" onClick={() => setNewOpen(true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10"><Plus className="size-3.5" aria-hidden />New contact</button>
            <ColumnPicker columns={columns} visible={table.visible} onChange={table.setVisible} defaults={defaultContactColumns} />
          </span>
        </div>
        <TableToolbar search={search} onSearch={setSearch} placeholder="Search name, address, phone, email…">
          <SavedFiltersMenu value={quick} onChange={setQuick} />
          <select aria-label="Board" value={board} onChange={(e) => setBoard(e.target.value)} className={chip}><option value="">Board</option>{pipelines.filter((p) => p.board === 'acq').map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          <MultiSelectPopover label="Owner" anyText="Anyone" value={owners} onChange={setOwners} groups={[{ options: people.map((p) => ({ id: p.id, label: p.name })) }]} />
          <MultiSelectPopover label="Import" anyText={importBatches.length ? 'Any import' : 'No imports yet'} value={imports} onChange={setImports} groups={[{ options: importBatches.map((b) => ({ id: b, label: b })) }]} />
          <CreatedFilter value={created} onChange={setCreated} />
          <Popover><PopoverTrigger className={chip}>Lists{lists.length > 0 && <span className="rounded-full bg-brand/20 px-1.5 text-[10px] text-brand">{lists.length}</span>}</PopoverTrigger>
            <PopoverContent align="start" className="w-64 gap-1 border border-line bg-surface p-2">
              {lists.length === 0 && <p className="px-2 py-1 text-xs text-muted">No saved lists yet.</p>}
              {lists.map((l) => <button key={l.id} type="button" onClick={() => { setSearch(l.search); setQuick(l.status ? { status: l.status } : {}) }} className="flex justify-between rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5">{l.name}<span className="text-muted">{rows.length}</span></button>)}
              <button type="button" onClick={() => { saveList(`List ${lists.length + 1}`, search, quick.status ?? null); toast('List saved') }} className="rounded-md px-2 py-1.5 text-left text-xs text-brand hover:bg-ink/5">Save current view as list</button></PopoverContent></Popover>
        </TableToolbar>
        {activeChips.length > 0 && <div className="flex flex-wrap gap-1.5">{activeChips.map((c) => <span key={c.k} className="inline-flex items-center gap-1 rounded-full bg-brand/15 px-2 py-0.5 text-[10px] text-brand">{c.label}<button type="button" aria-label={`Remove ${c.label}`} onClick={c.clear}><X className="size-3" /></button></span>)}</div>}
        <DataTable
          caption="Seller contacts" columns={columns} rows={rows} rowKey={(r) => r.id} visible={table.visible} sort={table.sort} onSort={table.toggleSort} selectable selected={table.selected}
          onToggleRow={table.toggleRow} onToggleAll={(all2) => table.setSelected(all2 ? new Set(rows.map((r) => r.id)) : new Set())} onRowClick={(r) => setDetail(r.id)}
          empty={<EmptyState icon={Users} title={tab === 'deals' ? 'No contacts match.' : 'No contacts without a deal.'} description="Try clearing a filter." />}
          card={(r) => <div className="text-xs"><p className="font-semibold">{r.name}</p><p className="text-muted">{r.phone} · {r.status}</p></div>}
        />
        <BulkActionBar count={ids.length} onClear={table.clearSelection}>
          <select aria-label="Assign to" value="" onChange={(e) => { patchMany(ids, { assignee: e.target.value }); toast('Assigned (local)'); table.clearSelection() }} className="h-8 rounded-md border border-line bg-paper px-2 text-xs"><option value="" disabled>Assign to…</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          <Popover><PopoverTrigger className="h-8 rounded-md border border-line px-2 text-xs">Add tag</PopoverTrigger><PopoverContent align="start" className="w-52 gap-2 border border-line bg-surface p-2"><input aria-label="Tag" value={tagText} onChange={(e) => setTagText(e.target.value)} placeholder="Tag" className="h-8 rounded-md border border-line bg-paper px-2 text-xs" />
            <button type="button" disabled={!tagText.trim()} onClick={() => { ids.forEach((id) => { const r = all.find((x) => x.id === id); if (r) patch(id, { tags: [...new Set([...r.tags, tagText.trim()])] }) }); setTagText(''); table.clearSelection() }} className="h-8 rounded-md bg-brand-strong text-xs text-white disabled:opacity-50">Add</button></PopoverContent></Popover>
          <select aria-label="Move stage" value="" onChange={(e) => { patchMany(ids, { status: e.target.value }); table.clearSelection() }} className="h-8 rounded-md border border-line bg-paper px-2 text-xs"><option value="" disabled>Move stage…</option>{stages.map((s) => <option key={s}>{s}</option>)}</select>
          <button type="button" onClick={() => { patchMany(ids, { archived: true }); toast('Archived (local)'); table.clearSelection() }} className="text-danger">Archive</button>
        </BulkActionBar>
      </PageBody>
      <ContactDetailPanel row={detailRow} onClose={() => setDetail(null)} />
      <NewContactDialog open={newOpen} onOpenChange={setNewOpen} /><ImportLeadsWizard open={importOpen} onOpenChange={setImportOpen} />
      <span className="sr-only">{savedFilters.length}</span>
    </PageContainer>
  )
}
