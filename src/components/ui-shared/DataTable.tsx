import type { ReactNode } from 'react'
import { EmptyState } from '@/components/ui-shared/EmptyState'

export interface DataTableColumn<T> {
  key: string
  header: string
  cell: (row: T) => ReactNode
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[]
  rows: T[]
  rowKey: (row: T) => string
  emptyMessage?: string
}

export function DataTable<T>({ columns, rows, rowKey, emptyMessage = 'No data to display' }: DataTableProps<T>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[11.5px]">
        <thead className="bg-thead-bg">
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className="text-thead p-2">
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length}>
                <EmptyState title={emptyMessage} />
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={rowKey(row)} className="border-b border-line hover:bg-ink/[0.03]">
                {columns.map((c) => (
                  <td key={c.key} className="p-2">
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
