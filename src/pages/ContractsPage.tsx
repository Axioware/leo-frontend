import { useMemo, useState } from 'react'
import { FolderPlus, PenLine, Plus, Send } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { ContractFolderSelect } from '@/components/contracts/ContractFolderSelect'
import { ContractTemplateTable } from '@/components/contracts/ContractTemplateTable'
import { SendContractDialog } from '@/components/contracts/SendContractDialog'
import { SentContractsTab } from '@/components/contracts/SentContractsTab'
import { BulkActionBar } from '@/components/data-table/BulkActionBar'
import { TableToolbar } from '@/components/data-table/TableToolbar'
import { SimulatedBadge } from '@/components/comms/SimulatedBadge'
import { SubTabs } from '@/components/management/SubTabs'
import { PageBand } from '@/components/page/PageBand'
import { PageBody } from '@/components/page/PageBody'
import { PageContainer } from '@/components/page/PageContainer'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { kindLabels } from '@/mocks/records'
import { useContractsStore } from '@/stores/contracts.store'
import type { ContractKind, ContractTemplate } from '@/types/records'

type Sort = 'az' | 'za' | 'changed' | 'sent'
const sel = 'h-9 rounded-lg border border-line bg-surface px-3 text-xs'

export default function ContractsPage() {
  const navigate = useNavigate()
  const { folders, templates } = useContractsStore()
  const { addFolder, deleteTemplates, moveTemplates } = useContractsStore.getState()
  const [tab, setTab] = useState<'templates' | 'sent'>('templates')
  const [folderId, setFolderId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState<ContractKind | ''>('')
  const [sort, setSort] = useState<Sort>('az')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [sendOpen, setSendOpen] = useState(false)
  const [folderOpen, setFolderOpen] = useState(false)
  const [folderName, setFolderName] = useState('')
  const [del, setDel] = useState<ContractTemplate[] | null>(null)

  const rows = useMemo(() => {
    const list = templates.filter((t) => (!folderId || t.folderId === folderId) && (!kind || t.kind === kind) && (!search || t.name.toLowerCase().includes(search.toLowerCase())))
    const by: Record<Sort, (a: ContractTemplate, b: ContractTemplate) => number> = { az: (a, b) => a.name.localeCompare(b.name), za: (a, b) => b.name.localeCompare(a.name), changed: (a, b) => b.changedAt - a.changedAt, sent: (a, b) => (b.lastSentAt ?? 0) - (a.lastSentAt ?? 0) }
    return [...list].sort(by[sort])
  }, [templates, folderId, kind, search, sort])
  const title = folders.find((f) => f.id === folderId)?.name ?? 'All Templates'
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })

  return (
    <PageContainer>
      <PageBand icon={PenLine} eyebrow={tab === 'sent' ? 'Sent' : 'Templates'} title={tab === 'sent' ? 'Sent contracts' : title} subtitle={tab === 'sent' ? undefined : `${rows.length} template${rows.length === 1 ? '' : 's'}`} actions={
        <>
          <SimulatedBadge />
          <button type="button" onClick={() => setSendOpen(true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-strong px-3 text-xs font-medium text-white"><Send className="size-3.5" aria-hidden />Send</button>
          <button type="button" onClick={() => setFolderOpen(true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10"><FolderPlus className="size-3.5" aria-hidden />New Folder</button>
          <button type="button" onClick={() => navigate('/contracts/templates/new')} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10"><Plus className="size-3.5" aria-hidden />New Template</button>
        </>
      } />
      <PageBody>
        <SubTabs label="Contracts sections" value={tab} onChange={setTab} tabs={[{ value: 'templates', label: 'Templates' }, { value: 'sent', label: 'Sent' }]} />
        {tab === 'templates' && <ContractFolderSelect value={folderId} onChange={setFolderId} />}
        <p className="text-[11px] text-muted">Sending with Atlas e-sign (simulated) · <button type="button" onClick={() => navigate('/settings/pipeline?s=contracts')} className="text-brand hover:underline">Contract settings</button></p>
        <TableToolbar search={search} onSearch={setSearch} placeholder="Search templates">
          {tab === 'templates' && <>
            <select aria-label="Kind" value={kind} onChange={(e) => setKind(e.target.value as ContractKind | '')} className={sel}><option value="">All kinds</option>{(Object.keys(kindLabels) as ContractKind[]).map((k) => <option key={k} value={k}>{kindLabels[k]}</option>)}</select>
            <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={sel}><option value="az">Name A to Z</option><option value="za">Name Z to A</option><option value="changed">Recently changed</option><option value="sent">Recently sent</option></select>
          </>}
        </TableToolbar>
        {tab === 'templates' ? (
          <>
            <ContractTemplateTable rows={rows} selected={selected} onToggle={toggle} onToggleAll={(all) => setSelected(all ? new Set(rows.map((r) => r.id)) : new Set())} onDelete={(t) => setDel([t])} />
            <BulkActionBar count={selected.size} onClear={() => setSelected(new Set())}>
              <select aria-label="Move to folder" value="" onChange={(e) => { moveTemplates([...selected], e.target.value || null); setSelected(new Set()) }} className="h-8 rounded-md border border-line bg-paper px-2 text-xs"><option value="" disabled>Move to…</option>{folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
              <button type="button" onClick={() => setDel(templates.filter((t) => selected.has(t.id)))} className="text-danger">Delete</button>
            </BulkActionBar>
          </>
        ) : <SentContractsTab search={search} />}
      </PageBody>
      <SendContractDialog open={sendOpen} onOpenChange={setSendOpen} />
      <Dialog open={folderOpen} onOpenChange={setFolderOpen}><DialogContent className="sm:max-w-sm"><DialogTitle>New folder</DialogTitle><DialogDescription>Group templates together.</DialogDescription>
        <input aria-label="Folder name" autoFocus value={folderName} onChange={(e) => setFolderName(e.target.value)} placeholder="Folder name" className="h-9 rounded-lg border border-line bg-paper px-3 text-xs" />
        <div className="flex justify-end gap-2"><button type="button" onClick={() => setFolderOpen(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button><button type="button" disabled={!folderName.trim()} onClick={() => { setFolderId(addFolder(folderName.trim())); setFolderName(''); setFolderOpen(false) }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Create</button></div></DialogContent></Dialog>
      <Dialog open={!!del} onOpenChange={(o) => !o && setDel(null)}><DialogContent className="sm:max-w-sm"><DialogTitle>Delete {del?.length === 1 ? `“${del[0].name}”` : `${del?.length} templates`}?</DialogTitle><DialogDescription>Contracts already sent are not affected.</DialogDescription>
        <div className="flex justify-end gap-2"><button type="button" onClick={() => setDel(null)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button><button type="button" onClick={() => { deleteTemplates((del ?? []).map((t) => t.id)); setSelected(new Set()); setDel(null) }} className="h-9 rounded-lg bg-danger px-4 text-xs font-medium text-white">Delete</button></div></DialogContent></Dialog>
    </PageContainer>
  )
}
