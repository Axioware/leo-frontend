import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import type { SortState } from '@/components/data-table/useTableState'
import { cn } from '@/lib/utils'

export interface DataColumn<T> {
  id: string
  header: string
  group?: string
  align?: 'right'
  className?: string
  sortable?: boolean
  cell: (row: T) => ReactNode
}

interface DataTableProps<T> {
  columns: DataColumn<T>[]
  rows: T[]
  rowKey: (row: T) => string
  visible?: string[]
  sort?: SortState | null
  onSort?: (id: string) => void
  selectable?: boolean
  selected?: Set<string>
  onToggleRow?: (id: string) => void
  onToggleAll?: (all: boolean) => void
  onRowClick?: (row: T) => void
  rowActions?: (row: T) => ReactNode
  empty?: ReactNode
  loading?: boolean
  maxHeight?: number | string
  /** Mobile (<md) card renderer; the table is hidden below md when provided. */
  card?: (row: T) => ReactNode
  caption: string
}

/** Generic table: sortable headers, selection, sticky header + first column, hover actions, loading/empty slots. */
export function DataTable<T>({ columns, rows, rowKey, visible, sort, onSort, selectable, selected, onToggleRow, onToggleAll, onRowClick, rowActions, empty, loading, maxHeight = 640, card, caption }: DataTableProps<T>) {
  const cols = visible ? columns.filter((c) => visible.includes(c.id)) : columns
  const allSelected = !!selected && rows.length > 0 && rows.every((r) => selected.has(rowKey(r)))
  return (
    <>
      <div className={cn('overflow-auto rounded-xl border border-line bg-surface', card && 'hidden md:block')} style={{ maxHeight }}>
        <table className="w-full border-separate border-spacing-0 text-left text-[11.5px]">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {selectable && <th scope="col" className="sticky top-0 left-0 z-30 w-9 border-b border-line bg-thead-bg p-2"><input type="checkbox" aria-label="Select all rows" checked={allSelected} onChange={(e) => onToggleAll?.(e.target.checked)} className="accent-[var(--brand-strong)]" /></th>}
              {cols.map((c) => {
                const active = sort?.id === c.id
                return (
                  <th key={c.id} scope="col" aria-sort={active ? (sort!.dir === 'asc' ? 'ascending' : 'descending') : undefined} className={cn('text-thead sticky top-0 z-20 border-b border-line bg-thead-bg p-2 whitespace-nowrap', c.align === 'right' && 'text-right')}>
                    {c.sortable !== false && onSort ? (
                      <button type="button" onClick={() => onSort(c.id)} className="inline-flex items-center gap-1 uppercase hover:text-ink">{c.header}{active ? (sort!.dir === 'asc' ? <ArrowUp className="size-3" aria-hidden /> : <ArrowDown className="size-3" aria-hidden />) : null}</button>
                    ) : c.header}
                  </th>
                )
              })}
              {rowActions && <th scope="col" className="sticky top-0 z-20 w-12 border-b border-line bg-thead-bg p-2"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody>
            {loading && [0, 1, 2, 3].map((i) => <tr key={i}><td colSpan={cols.length + 2} className="border-b border-line p-3"><div className="h-4 animate-pulse rounded bg-ink/10" /></td></tr>)}
            {!loading && rows.length === 0 && <tr><td colSpan={cols.length + 2}>{empty}</td></tr>}
            {!loading && rows.map((r) => {
              const id = rowKey(r)
              return (
                <tr key={id} className={cn('group hover:bg-ink/[0.03]', onRowClick && 'cursor-pointer', selected?.has(id) && 'bg-brand/5')} onClick={() => onRowClick?.(r)}>
                  {selectable && <td className="sticky left-0 z-10 border-b border-line bg-surface p-2" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label="Select row" checked={selected?.has(id) ?? false} onChange={() => onToggleRow?.(id)} className="accent-[var(--brand-strong)]" /></td>}
                  {cols.map((c, i) => <td key={c.id} className={cn('border-b border-line p-2 align-middle whitespace-nowrap', c.align === 'right' && 'text-right', !selectable && i === 0 && 'sticky left-0 z-10 bg-surface', c.className)}>{c.cell(r)}</td>)}
                  {rowActions && <td className="border-b border-line p-2" onClick={(e) => e.stopPropagation()}>{rowActions(r)}</td>}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {card && (
        <ul className="space-y-2 md:hidden">
          {rows.length === 0 && !loading && <li>{empty}</li>}
          {rows.map((r) => <li key={rowKey(r)} onClick={() => onRowClick?.(r)} className="rounded-xl border border-line bg-surface p-3">{card(r)}</li>)}
        </ul>
      )}
    </>
  )
}
