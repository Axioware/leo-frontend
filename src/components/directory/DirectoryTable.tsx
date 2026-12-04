import { Edit3, MessageSquare, Trash2 } from 'lucide-react'
import { DataTable, type DataColumn } from '@/components/data-table/DataTable'
import { EmptyState } from '@/components/data-table/EmptyState'
import type { SortState } from '@/components/data-table/useTableState'
import { displayName, location } from '@/components/directory/directoryHelpers'
import { FavoriteStar } from '@/components/directory/FavoriteStar'
import { RankBadge } from '@/components/directory/RankBadge'
import type { DirectoryContact } from '@/types/records'

interface Props {
  rows: DirectoryContact[]
  sort: SortState | null
  onSort: (id: string) => void
  onOpen: (c: DirectoryContact) => void
  onFavorite: (id: string) => void
  onConversation: (c: DirectoryContact) => void
  onEdit: (c: DirectoryContact) => void
  onDelete: (c: DirectoryContact) => void
  emptyTitle: string
  emptyDescription?: string
}

export const directorySortValue = (c: DirectoryContact, id: string): string | number | null => {
  switch (id) {
    case 'name': return displayName(c).toLowerCase()
    case 'rank': return c.rank
    case 'deals': return c.deals
    case 'closed': return c.closed
    case 'phone': return c.phone
    case 'email': return c.email
    case 'location': return location(c)
    case 'county': return c.county
    case 'fav': return c.favorite ? 1 : 0
    default: return null
  }
}
const dash = <span className="text-muted-2">—</span>
const icon = 'rounded p-1 text-muted hover:bg-ink/10 hover:text-ink'

export function DirectoryTable({ rows, sort, onSort, onOpen, onFavorite, onConversation, onEdit, onDelete, emptyTitle, emptyDescription }: Props) {
  const cols: DataColumn<DirectoryContact>[] = [
    { id: 'fav', header: '★', cell: (c) => <FavoriteStar on={c.favorite} onToggle={() => onFavorite(c.id)} name={displayName(c)} /> },
    { id: 'rank', header: 'Rank', cell: (c) => <RankBadge rank={c.rank} /> },
    { id: 'name', header: 'Name', cell: (c) => <div><span className="font-semibold">{displayName(c)}</span>{c.company && fullNameDiffers(c) && <span className="block text-[10.5px] text-muted">{c.company}</span>}</div> },
    { id: 'deals', header: 'Deals', align: 'right', cell: (c) => c.deals || dash },
    { id: 'closed', header: 'Closed', align: 'right', cell: (c) => c.closed || dash },
    { id: 'phone', header: 'Phone', cell: (c) => c.phone || dash },
    { id: 'email', header: 'Email', cell: (c) => c.email || dash },
    { id: 'website', header: 'Website', sortable: false, cell: (c) => c.website || dash },
    { id: 'location', header: 'Location', cell: (c) => location(c) || dash },
    { id: 'county', header: 'County', cell: (c) => c.county || dash },
    { id: 'tags', header: 'Tags', sortable: false, cell: (c) => (c.tags.length ? <span className="flex gap-1">{c.tags.slice(0, 3).map((t) => <span key={t} className="rounded bg-ink/10 px-1.5 py-0.5 text-[10px] text-muted">{t}</span>)}</span> : dash) },
    { id: 'notes', header: 'Notes', sortable: false, cell: (c) => <span className="block max-w-[180px] truncate text-muted">{c.notes || '—'}</span> },
  ]
  return (
    <DataTable
      caption="Directory contacts" columns={cols} rows={rows} rowKey={(c) => c.id} sort={sort} onSort={onSort} onRowClick={onOpen}
      empty={<EmptyState title={emptyTitle} description={emptyDescription} />}
      card={(c) => <div className="text-xs"><p className="font-semibold">{displayName(c)}</p><p className="text-muted">{c.phone} · {location(c)}</p></div>}
      rowActions={(c) => (
        <span className="flex gap-0.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100">
          <button type="button" aria-label={`Open conversation with ${displayName(c)}`} onClick={() => onConversation(c)} className={icon}><MessageSquare className="size-3.5" /></button>
          <button type="button" aria-label={`Edit ${displayName(c)}`} onClick={() => onEdit(c)} className={icon}><Edit3 className="size-3.5" /></button>
          <button type="button" aria-label={`Delete ${displayName(c)}`} onClick={() => onDelete(c)} className={`${icon} hover:text-danger`}><Trash2 className="size-3.5" /></button>
        </span>
      )}
    />
  )
}
const fullNameDiffers = (c: DirectoryContact) => !!(c.firstName || c.lastName)
