import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { MoreHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { DocStatusChip } from '@/components/contracts/SignerStatusChip'
import { SigningStatusTimeline } from '@/components/contracts/SigningStatusTimeline'
import { DocumentPreview } from '@/components/contracts/DocumentPreview'
import { DataTable, type DataColumn } from '@/components/data-table/DataTable'
import { EmptyState } from '@/components/data-table/EmptyState'
import { useTableState } from '@/components/data-table/useTableState'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Sheet } from '@/components/ui/sheet'
import { demoNow } from '@/mocks/now'
import { useContractsStore } from '@/stores/contracts.store'
import { useUiStore } from '@/stores/ui.store'
import type { ContractDocument } from '@/types/records'

const progress = (d: ContractDocument) => `${d.signers.filter((s) => s.status === 'signed').length} of ${d.signers.length} signed`

export function SentContractsTab({ search }: { search: string }) {
  const docs = useContractsStore((s) => s.documents)
  const patch = useContractsStore((s) => s.patchDocument)
  const toast = useUiStore((s) => s.showToast)
  const [openId, setOpenId] = useState<string | null>(null)
  const [voidDoc, setVoidDoc] = useState<ContractDocument | null>(null)
  const sortValue = (d: ContractDocument, id: string) => (id === 'sent' ? d.sentAt : id === 'activity' ? d.lastActivityAt : id === 'doc' ? d.name : id === 'status' ? d.status : d.sellerName)
  const table = useTableState<ContractDocument>({ defaultVisible: [], sortValue })
  const rows = useMemo(() => table.sortRows(docs.filter((d) => !search || `${d.name} ${d.sellerName}`.toLowerCase().includes(search.toLowerCase()))), [docs, search, table])
  const open = docs.find((d) => d.id === openId)
  const cols: DataColumn<ContractDocument>[] = [
    { id: 'doc', header: 'Document', cell: (d) => <span className="font-semibold">{d.name}</span> },
    { id: 'seller', header: 'Deal / Seller', cell: (d) => (d.leadId ? <Link to={`/leads/${d.leadId}`} onClick={(e) => e.stopPropagation()} className="text-brand hover:underline">{d.sellerName}</Link> : d.sellerName) },
    { id: 'template', header: 'Template', cell: (d) => d.templateName },
    { id: 'status', header: 'Status', cell: (d) => <DocStatusChip status={d.status} /> },
    { id: 'progress', header: 'Signers', sortable: false, cell: (d) => progress(d) },
    { id: 'sent', header: 'Sent', cell: (d) => (d.sentAt ? format(d.sentAt, 'MMM d') : '—') },
    { id: 'activity', header: 'Last activity', cell: (d) => format(d.lastActivityAt, 'MMM d, h:mm a') },
  ]
  const sim = (what: string) => toast(`Simulated: ${what}. Nothing was sent.`)
  return (
    <>
      <DataTable caption="Sent contracts" columns={cols} rows={rows} rowKey={(d) => d.id} sort={table.sort} onSort={table.toggleSort} onRowClick={(d) => setOpenId(d.id)} empty={<EmptyState title="No contracts sent yet." />}
        card={(d) => <div className="text-xs"><p className="font-semibold">{d.name}</p><p className="text-muted">{d.sellerName} · {progress(d)}</p></div>}
        rowActions={(d) => (
          <DropdownMenu><DropdownMenuTrigger aria-label={`Actions for ${d.name}`} className="rounded p-1 text-muted hover:bg-ink/10"><MoreHorizontal className="size-4" /></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40 border border-line bg-surface">
              <DropdownMenuItem onClick={() => setOpenId(d.id)}>View</DropdownMenuItem><DropdownMenuItem onClick={() => sim('resend queued locally')}>Resend</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setVoidDoc(d)}>Void</DropdownMenuItem><DropdownMenuItem onClick={() => sim('download prepared locally')}>Download</DropdownMenuItem>
            </DropdownMenuContent></DropdownMenu>
        )} />
      {open && <Sheet open onOpenChange={(o) => !o && setOpenId(null)} title={open.name} description={`${open.sellerName} · ${progress(open)}`}><div className="min-h-0 flex-1 space-y-4 overflow-y-auto"><SigningStatusTimeline doc={open} /><DocumentPreview pages={3} /></div></Sheet>}
      <Dialog open={!!voidDoc} onOpenChange={(o) => !o && setVoidDoc(null)}><DialogContent className="sm:max-w-sm"><DialogTitle>Void this contract?</DialogTitle><DialogDescription>Simulated: it is marked as declined locally. Nothing is sent to signers.</DialogDescription>
        <div className="flex justify-end gap-2"><button type="button" onClick={() => setVoidDoc(null)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button>
          <button type="button" onClick={() => { if (voidDoc) patch(voidDoc.id, (d) => ({ status: 'declined', lastActivityAt: demoNow(), audit: [...d.audit, { at: demoNow(), text: 'Voided (simulated)' }] })); setVoidDoc(null) }} className="h-9 rounded-lg bg-danger px-4 text-xs font-medium text-white">Void</button></div></DialogContent></Dialog>
    </>
  )
}
