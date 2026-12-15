import { useMemo, useState } from 'react'
import { Database, MoreHorizontal, Star, Upload } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { SimulatedBadge } from '@/components/comms/SimulatedBadge'
import { directorySortValue, DirectoryTable } from '@/components/directory/DirectoryTable'
import { DirectoryCardGrid } from '@/components/directory/DirectoryCardGrid'
import { DirectoryContactDialog } from '@/components/directory/DirectoryContactDialog'
import { DirectoryContactPanel } from '@/components/directory/DirectoryContactPanel'
import { DirectoryTabs } from '@/components/directory/DirectoryTabs'
import { displayName } from '@/components/directory/directoryHelpers'
import { ImportCsvDialog } from '@/components/directory/ImportCsvDialog'
import { ViewToggle } from '@/components/directory/ViewToggle'
import { TableToolbar } from '@/components/data-table/TableToolbar'
import { useTableState } from '@/components/data-table/useTableState'
import { MultiSelectPopover } from '@/components/management/MultiSelectPopover'
import { PageBand } from '@/components/page/PageBand'
import { PageBody } from '@/components/page/PageBody'
import { PageContainer } from '@/components/page/PageContainer'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { categoryLabels } from '@/mocks/records'
import { samePhone } from '@/lib/phone'
import { useCommsStore } from '@/stores/comms.store'
import { inCategory, useDirectoryStore } from '@/stores/directory.store'
import { cn } from '@/lib/utils'
import type { DirectoryCategory, DirectoryContact } from '@/types/records'

const opt = (a: string[]) => [{ options: [...new Set(a.filter(Boolean))].sort().map((x) => ({ id: x, label: x })) }]

export default function DispoDatabasePage() {
  const navigate = useNavigate()
  const contacts = useDirectoryStore((s) => s.contacts)
  const { toggleFavorite, remove, clearAll, reseed } = useDirectoryStore.getState()
  const [cat, setCat] = useState<DirectoryCategory>('buyers')
  const [search, setSearch] = useState('')
  const [favOnly, setFavOnly] = useState(false)
  const [view, setView] = useState<'table' | 'cards'>('table')
  const [states, setStates] = useState<string[]>([])
  const [cities, setCities] = useState<string[]>([])
  const [counties, setCounties] = useState<string[]>([])
  const [phoneTypes, setPhoneTypes] = useState<string[]>([])
  const [panel, setPanel] = useState<string | null>(null)
  const [dialog, setDialog] = useState<{ open: boolean; editing: DirectoryContact | null }>({ open: false, editing: null })
  const [importOpen, setImportOpen] = useState(false)
  const [del, setDel] = useState<DirectoryContact | null>(null)
  const table = useTableState<DirectoryContact>({ defaultVisible: [], sortValue: directorySortValue })

  const tabRows = inCategory(contacts, cat)
  const rows = useMemo(() => table.sortRows(tabRows.filter((c) => {
    const q = search.trim().toLowerCase()
    if (q && !`${displayName(c)} ${c.company} ${c.phone} ${c.email} ${c.tags.join(' ')}`.toLowerCase().includes(q)) return false
    if (favOnly && !c.favorite) return false
    if (states.length && !states.includes(c.state)) return false
    if (cities.length && !cities.includes(c.city)) return false
    if (counties.length && !counties.includes(c.county)) return false
    if (phoneTypes.length && !phoneTypes.includes(c.phoneType)) return false
    return true
  })), [tabRows, search, favOnly, states, cities, counties, phoneTypes, table])
  const open = (c: DirectoryContact) => setPanel(c.id)
  const conversation = (c: DirectoryContact) => { const t = useCommsStore.getState().threads.find((x) => samePhone(x.phone, c.phone)); navigate(t ? `/inbox?thread=${t.id}` : `/inbox?new=${encodeURIComponent(c.phone)}`) }
  const label = categoryLabels[cat]
  const empty = cat === 'buyers' ? { t: `No ${label.toLowerCase()} yet, add your cash buyers to blast them new deals.`, d: undefined } : { t: `No ${label.toLowerCase()} yet.`, d: 'Use the Add button to create one.' }
  const dis = tabRows.length === 0
  const chipDisabled = dis ? 'pointer-events-none opacity-50' : ''

  return (
    <PageContainer>
      <PageBand icon={Database} title="Operations Database" subtitle={`${inCategory(contacts, 'buyers').length} buyers · ${inCategory(contacts, 'unknown').length} unknown`} actions={
        <>
          <SimulatedBadge />
          <button type="button" onClick={() => setImportOpen(true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10"><Upload className="size-3.5" aria-hidden />Import CSV</button>
          <button type="button" onClick={() => setDialog({ open: true, editing: null })} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">{cat === 'buyers' ? 'Add Buyer' : 'Add Contact'}</button>
          <Popover><PopoverTrigger aria-label="Demo data menu" className="flex size-9 items-center justify-center rounded-lg border border-line text-muted hover:text-ink"><MoreHorizontal className="size-4" aria-hidden /></PopoverTrigger>
            <PopoverContent align="end" className="w-48 gap-0 border border-line bg-surface p-1"><button type="button" onClick={clearAll} className="rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5">Clear directory (demo)</button><button type="button" onClick={reseed} className="rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5">Re-seed directory</button></PopoverContent></Popover>
        </>
      } />
      <PageBody>
        <DirectoryTabs value={cat} onChange={(c) => { setCat(c); setPanel(null) }} contacts={contacts} />
        <TableToolbar search={search} onSearch={setSearch} placeholder="Search name, company, phone, email, tags…" actions={<ViewToggle value={view} onChange={setView} />}>
          <button type="button" aria-pressed={favOnly} onClick={() => setFavOnly((f) => !f)} className={cn('inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs', favOnly ? 'border-amber-400 bg-amber-400/10 text-amber-300' : 'border-line bg-surface')}><Star className={cn('size-3.5', favOnly && 'fill-amber-400')} aria-hidden />Favorites</button>
          <span className={chipDisabled}><MultiSelectPopover label="State" anyText="Any state" value={states} onChange={setStates} groups={opt(tabRows.map((c) => c.state))} /></span>
          <span className={chipDisabled}><MultiSelectPopover label="City" anyText="Any city" value={cities} onChange={setCities} groups={opt(tabRows.map((c) => c.city))} /></span>
          <span className={chipDisabled}><MultiSelectPopover label="County" anyText="Any county" value={counties} onChange={setCounties} groups={opt(tabRows.map((c) => c.county))} /></span>
          <MultiSelectPopover label="Phone type" anyText="Any type" value={phoneTypes} onChange={setPhoneTypes} groups={opt(['Mobile', 'Landline', 'VoIP', 'Unknown'])} />
        </TableToolbar>
        {view === 'table' || rows.length === 0 ? (
          <DirectoryTable rows={rows} sort={table.sort} onSort={table.toggleSort} onOpen={open} onFavorite={toggleFavorite} onConversation={conversation} onEdit={(c) => setDialog({ open: true, editing: c })} onDelete={setDel} emptyTitle={tabRows.length === 0 ? empty.t : 'No contacts match.'} emptyDescription={tabRows.length === 0 ? empty.d : 'Try clearing a filter.'} />
        ) : <DirectoryCardGrid rows={rows} onOpen={open} onFavorite={toggleFavorite} />}
      </PageBody>
      <DirectoryContactPanel contact={contacts.find((c) => c.id === panel) ?? null} onClose={() => setPanel(null)} />
      <DirectoryContactDialog open={dialog.open} onOpenChange={(o) => setDialog((d) => ({ ...d, open: o }))} category={cat} editing={dialog.editing} />
      <ImportCsvDialog open={importOpen} onOpenChange={setImportOpen} category={cat} />
      <Dialog open={!!del} onOpenChange={(o) => !o && setDel(null)}><DialogContent className="sm:max-w-sm"><DialogTitle>Delete {del ? displayName(del) : ''}?</DialogTitle><DialogDescription>This removes the contact from the directory.</DialogDescription>
        <div className="flex justify-end gap-2"><button type="button" onClick={() => setDel(null)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button><button type="button" onClick={() => { if (del) remove(del.id); setDel(null) }} className="h-9 rounded-lg bg-danger px-4 text-xs font-medium text-white">Delete</button></div></DialogContent></Dialog>
    </PageContainer>
  )
}
