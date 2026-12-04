import { useMemo, useState, type ReactNode } from 'react'
import { ChevronDown, Columns3, Download } from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { EmptyState } from '@/components/ui-shared/EmptyState'
import { cn } from '@/lib/utils'

export interface ReportColumn<T> {
  key: string
  header: string
  align?: 'left' | 'right'
  cell: (row: T) => ReactNode
  csv: (row: T) => string | number
}

interface ReportTableProps<T> {
  columns: ReportColumn<T>[]
  rows: T[]
  rowKey: (row: T) => string
  totalRow?: T
  /** Named column presets; the first one is applied initially. */
  presets?: Record<string, string[]>
  csvName?: string
  emptyMessage?: string
  toolbar?: boolean
  maxHeight?: number
  rowClassName?: (row: T) => string | undefined
  /** Rows exported by CSV; defaults to `rows` (use for paginated tables). */
  csvRows?: T[]
}

export function downloadCsv(name: string, header: string[], lines: (string | number)[][]) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
  const text = [header, ...lines].map((r) => r.map(esc).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${name}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export function ReportTable<T>({ columns, rows, rowKey, totalRow, presets, csvName = 'report', emptyMessage = 'No data in this range', toolbar = true, maxHeight = 520, rowClassName, csvRows }: ReportTableProps<T>) {
  const presetNames = presets ? Object.keys(presets) : []
  const [preset, setPreset] = useState(presetNames[0] ?? '')
  const [visible, setVisible] = useState<string[]>(() => (presets && presetNames.length ? presets[presetNames[0]] : columns.map((c) => c.key)))
  const first = columns[0]?.key
  const shown = useMemo(() => columns.filter((c) => c.key === first || visible.includes(c.key)), [columns, visible, first])

  const exportCsv = () => downloadCsv(csvName, shown.map((c) => c.header), [...(csvRows ?? rows), ...(totalRow ? [totalRow] : [])].map((r) => shown.map((c) => c.csv(r))))

  return (
    <div>
      {toolbar && (
        <div className="flex flex-wrap items-center justify-end gap-2 px-4 pb-3">
          <button type="button" onClick={exportCsv} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10">
            <Download className="size-3.5" aria-hidden /> CSV
          </button>
          {presetNames.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10" aria-label="Column preset">
                {preset} <ChevronDown className="size-3" aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40 border border-line bg-surface">
                {presetNames.map((n) => (
                  <DropdownMenuItem key={n} onClick={() => { setPreset(n); setVisible(presets![n]) }}>{n}</DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <Popover>
            <PopoverTrigger className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10" aria-label="Choose columns">
              <Columns3 className="size-3.5" aria-hidden /> Columns <span className="text-muted">{columns.length}</span>
            </PopoverTrigger>
            <PopoverContent align="end" className="max-h-[320px] w-56 gap-0 overflow-y-auto border border-line bg-surface p-1">
              {columns.slice(1).map((c) => (
                <label key={c.key} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs hover:bg-ink/5">
                  <input type="checkbox" className="size-3.5 accent-[var(--brand-strong)]" checked={visible.includes(c.key)} onChange={() => setVisible((v) => (v.includes(c.key) ? v.filter((k) => k !== c.key) : [...v, c.key]))} />
                  {c.header}
                </label>
              ))}
            </PopoverContent>
          </Popover>
        </div>
      )}
      <div className="overflow-auto" style={{ maxHeight }}>
        <table className="w-full border-separate border-spacing-0 text-left text-[11.5px] tabular-nums">
          <thead>
            <tr>
              {shown.map((c, i) => (
                <th key={c.key} scope="col" className={cn('text-thead sticky top-0 z-20 border-b border-line bg-thead-bg p-2 whitespace-nowrap', i === 0 && 'left-0 z-30', c.align === 'right' && 'text-right')}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={shown.length}><EmptyState title={emptyMessage} /></td></tr>
            ) : (
              rows.map((row) => (
                <tr key={rowKey(row)} className={cn('group hover:bg-ink/[0.03]', rowClassName?.(row))}>
                  {shown.map((c, i) => (
                    <td key={c.key} className={cn('border-b border-line p-2 whitespace-nowrap', i === 0 && 'sticky left-0 z-10 bg-surface font-medium group-hover:bg-[color-mix(in_srgb,var(--surface),var(--ink)_3%)]', c.align === 'right' && 'text-right')}>
                      {c.cell(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
          {totalRow && rows.length > 0 && (
            <tfoot>
              <tr className="font-bold">
                {shown.map((c, i) => (
                  <td key={c.key} className={cn('sticky bottom-0 z-10 border-t border-line bg-surface p-2 whitespace-nowrap', i === 0 && 'left-0 z-20', c.align === 'right' && 'text-right')}>
                    {c.cell(totalRow)}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  )
}
