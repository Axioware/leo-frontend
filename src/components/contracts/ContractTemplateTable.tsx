import { MoreHorizontal } from 'lucide-react'
import { format } from 'date-fns'
import { useNavigate } from 'react-router-dom'
import { DataTable, type DataColumn } from '@/components/data-table/DataTable'
import { EmptyState } from '@/components/data-table/EmptyState'
import type { SortState } from '@/components/data-table/useTableState'
import { Badge } from '@/components/ui-shared/Badge'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { kindLabels } from '@/mocks/records'
import { useContractsStore } from '@/stores/contracts.store'
import type { ContractTemplate } from '@/types/records'

export const templateStatus = (t: ContractTemplate) => (!t.fileName ? 'Needs a PDF' : t.needsReview ? 'Needs review' : 'Ready')

interface Props {
  rows: ContractTemplate[]
  sort?: SortState | null
  onSort?: (id: string) => void
  selected: Set<string>
  onToggle: (id: string) => void
  onToggleAll: (all: boolean) => void
  onDelete: (t: ContractTemplate) => void
}

export function ContractTemplateTable({ rows, sort, onSort, selected, onToggle, onToggleAll, onDelete }: Props) {
  const navigate = useNavigate()
  const folders = useContractsStore((s) => s.folders)
  const move = useContractsStore((s) => s.moveTemplates)
  const cols: DataColumn<ContractTemplate>[] = [
    { id: 'name', header: 'Name', cell: (t) => <div><span className="font-semibold">{t.name}</span>{!t.fileName && <span className="block text-[10.5px] text-amber-400">Upload the blank contract to start.</span>}</div> },
    { id: 'kind', header: 'Kind', cell: (t) => <div>{kindLabels[t.kind]}<span className="block text-[10.5px] text-muted">{t.fileName ? `${t.pages} pages` : 'No PDF yet'}</span></div> },
    { id: 'status', header: 'Status', cell: (t) => { const s = templateStatus(t); return <Badge variant={s === 'Ready' ? 'success' : 'neutral'} className={s !== 'Ready' ? 'bg-amber-500/15 text-amber-300' : ''}>{s}</Badge> } },
    { id: 'sent', header: 'Sent', cell: (t) => <div>{t.sentCount ? `Sent ${t.sentCount} times · last ${format(t.lastSentAt ?? 0, 'MMM d')}` : 'Not sent yet'}<span className="block text-[10.5px] text-muted">Changed {format(t.changedAt, 'MMM d')}</span></div> },
  ]
  return (
    <DataTable
      caption="Contract templates" columns={cols} rows={rows} rowKey={(t) => t.id} sort={sort} onSort={onSort} selectable selected={selected} onToggleRow={onToggle} onToggleAll={onToggleAll}
      onRowClick={(t) => navigate(`/contracts/templates/${t.id}`)} empty={<EmptyState title="No templates here yet." description="Create one with New Template." />}
      card={(t) => <div className="text-xs"><p className="font-semibold">{t.name}</p><p className="text-muted">{kindLabels[t.kind]} · {templateStatus(t)}</p></div>}
      rowActions={(t) => (
        <DropdownMenu>
          <DropdownMenuTrigger aria-label={`Actions for ${t.name}`} className="rounded p-1 text-muted hover:bg-ink/10 hover:text-ink"><MoreHorizontal className="size-4" /></DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52 border border-line bg-surface">
            <DropdownMenuItem onClick={() => navigate(`/contracts/templates/${t.id}`)}>Edit</DropdownMenuItem>
            {folders.map((f) => <DropdownMenuItem key={f.id} onClick={() => move([t.id], f.id)}>Move to {f.name}</DropdownMenuItem>)}
            <DropdownMenuItem onClick={() => move([t.id], null)}>Move to no folder</DropdownMenuItem>
            <DropdownMenuItem className="text-danger" onClick={() => onDelete(t)}>Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    />
  )
}
