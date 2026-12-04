import { useMemo } from 'react'
import { InlineNumberLink } from '@/components/management/RecordsDialog'
import { ReportTable, type ReportColumn } from '@/components/management/ReportTable'
import { formatMetric, type MetricColumn } from '@/features/management/selectors/columns'
import { sumSets, type MetricRow } from '@/features/management/selectors/metrics'
import { leadRecords } from '@/features/management/selectors/records'

interface MetricTableProps {
  rows: MetricRow[]
  columns: MetricColumn[]
  firstHeader: string
  presets: Record<string, string[]>
  csvName: string
  showTotal?: boolean
  emptyMessage?: string
}

/** ReportTable fed by MetricRows + MetricColumn definitions; counts are clickable. */
export function MetricTable({ rows, columns, firstHeader, presets, csvName, showTotal = true, emptyMessage }: MetricTableProps) {
  const total = useMemo<MetricRow>(() => ({ key: 'total', label: 'Total', sets: sumSets(rows), spend: rows.reduce((s, r) => s + r.spend, 0), repIds: [] }), [rows])
  const cols = useMemo<ReportColumn<MetricRow>[]>(
    () => [
      { key: 'label', header: firstHeader, cell: (r) => r.label, csv: (r) => r.label },
      ...columns.map((c): ReportColumn<MetricRow> => {
        const val = (r: MetricRow) => (r.key === 'total' && c.total ? c.total(rows, total) : c.value(r))
        return {
          key: c.key, header: c.header, align: 'right',
          csv: (r) => val(r) ?? '',
          cell: (r) => {
            const v = val(r)
            const text = formatMetric(c.kind, v)
            if (text === '—') return <span className="text-muted-2">—</span>
            if (c.leads && v) return <InlineNumberLink value={text} records={() => leadRecords(`${r.label} · ${c.header}`, c.leads!(r))} />
            return text
          },
        }
      }),
    ],
    [columns, firstHeader, rows, total],
  )
  return <ReportTable columns={cols} rows={rows} rowKey={(r) => r.key} totalRow={showTotal ? total : undefined} presets={presets} csvName={csvName} emptyMessage={emptyMessage} />
}
