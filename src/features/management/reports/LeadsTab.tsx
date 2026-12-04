import { openLeadByName } from '@/lib/openLead'
import { useNavigate } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { format } from 'date-fns'
import { DateRangeSelect } from '@/components/management/DateRangeSelect'
import { ReportChips } from '@/components/management/FilterChips'
import { ReportTable, type ReportColumn } from '@/components/management/ReportTable'
import { TabHeader } from '@/components/management/TabHeader'
import { Card } from '@/components/ui-shared/Card'
import { Skeleton } from '@/components/ui/skeleton'
import { useManagementQuery, useReportFilters } from '@/features/management/hooks'
import { selectLeads } from '@/features/management/selectors/reports'
import { formatCurrency } from '@/lib/format'
import { formatRangeLabel } from '@/lib/date-ranges'
import type { Lead } from '@/mocks/management/types'
import { useUiStore } from '@/stores/ui.store'

const PAGE = 25
const d = (t: number | null | undefined) => (t ? format(new Date(t), 'MM/dd/yyyy') : '')
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-')
const flag = (b: boolean) => (b ? 'Yes' : '')
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)

export function LeadsTab() {
  const rf = useReportFilters({ preset: 'this-month' })
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const toast = useUiStore((s) => s.showToast)
  const navigate = useNavigate()
  const q = useManagementQuery(['leads', rf.key], (data) => selectLeads(data, rf.filters))

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase()
    return (q.data ?? []).filter((l) => !s || `${l.name} ${l.phone} ${l.email} ${l.address}`.toLowerCase().includes(s))
  }, [q.data, search])

  const cols: ReportColumn<Lead>[] = useMemo(() => {
    const c = (key: string, header: string, get: (l: Lead) => string | number, cell?: (l: Lead) => React.ReactNode): ReportColumn<Lead> => ({ key, header, cell: cell ?? get, csv: get })
    return [
      c('date', 'Date', (l) => d(l.createdAt)),
      c('name', 'Name', (l) => l.name, (l) => <button type="button" className="text-brand hover:underline" onClick={() => openLeadByName(navigate, l.name, toast)}>{l.name}</button>),
      c('address', 'Address', (l) => `${l.address}, ${l.city}, ${l.state} 00000`),
      c('phone', 'Phone', (l) => l.phone),
      c('email', 'Email', (l) => l.email),
      c('scale', 'Motivation scale', (l) => l.motivation),
      c('disposition', 'Disposition', (l) => l.stage),
      c('spread', 'Deal spread', (l) => (l.underMao ? formatCurrency(l.underMao) : '')),
      c('leadDate', 'Lead date', (l) => d(l.createdAt)),
      c('contact', 'Contact made date', (l) => d(l.contactedAt)),
      c('qualified', 'Qualified date', (l) => d(l.qualifiedAt)),
      c('offer', 'Offer date', (l) => d(l.offerAt)),
      c('contract', 'Contract date', (l) => d(l.contractAt)),
      c('escrow', 'Escrow date', (l) => d(l.deal?.escrowAt)),
      c('closed', 'Closed date', (l) => d(l.deal?.closedAt)),
      c('nu', 'Net - Unqualified', (l) => flag(!l.excluded && !l.qualifiedAt)),
      c('qno', 'Qualified - No Offer', (l) => flag(!!l.qualifiedAt && !l.offerAt)),
      c('onc', 'Offer - No Contract', (l) => flag(!!l.offerAt && !l.contractAt)),
      c('notes', 'Notes', (l) => l.notes),
      c('motivation', 'Motivation', (l) => (l.motivation >= 8 ? 'High' : l.motivation >= 5 ? 'Medium' : 'Low')),
      c('asking', 'Asking price', (l) => formatCurrency(l.askingPrice)),
      c('listed', 'Listed', (l) => (l.stage.startsWith('On Market') ? 'Yes' : 'No')),
      c('geo', 'Geolocation', (l) => `${(30 + (hash(l.id) % 1000) / 100).toFixed(4)}, ${(-100 + (hash(l.id + 'x') % 1000) / 100).toFixed(4)}`),
      c('utm_source', 'utm_source', (l) => slug(l.channel)),
      c('utm_campaign_name', 'utm_campaign_name', (l) => l.campaign),
      c('utm_campaign', 'utm_campaign', (l) => slug(l.vendor)),
      c('utm_adgroup', 'utm_adgroup', (l) => `ag-${hash(l.id) % 40}`),
      c('utm_ad', 'utm_ad', (l) => `ad-${hash(l.id) % 90}`),
      c('utm_term', 'utm_term', (l) => `sell-house-${slug(l.city)}`),
    ]
  }, [toast, navigate])
  const presets = { Default: ['date', 'name', 'address', 'phone', 'disposition', 'spread', 'contact', 'offer', 'contract'], Compact: ['name', 'address', 'disposition'], Full: cols.map((c) => c.key) }
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE))
  const cur = Math.min(page, pages - 1)
  const shown = filtered.slice(cur * PAGE, cur * PAGE + PAGE)

  return (
    <>
      <TabHeader title="Leads" description="Every lead that came in during these dates, newest first, the same leads as New leads. Pick any of their fields as a column.">
        <span className="text-xs text-muted">{formatRangeLabel(rf.range)}</span>
        <DateRangeSelect value={rf.rangeValue} onChange={(v) => { rf.setRangeValue(v); setPage(0) }} />
      </TabHeader>
      <div className="flex flex-wrap items-center gap-2">
        <ReportChips filters={rf.filters} onChange={(p) => { rf.patch(p); setPage(0) }} />
        <div className="relative ml-auto min-w-[240px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" aria-hidden />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0) }} aria-label="Search leads" placeholder="Search name, phone, email or address" className="h-9 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-xs outline-none placeholder:text-muted-2 focus-visible:border-brand" />
        </div>
      </div>
      <Card className="p-0 py-4">
        {!q.data ? <Skeleton className="m-4 h-64" /> : (
          <ReportTable columns={cols} rows={shown} csvRows={filtered} rowKey={(l) => l.id} presets={presets} csvName="leads" emptyMessage="No leads match." rowClassName={(l) => (l.archived ? 'opacity-50' : undefined)} maxHeight={640} />
        )}
        <div className="flex items-center justify-between px-4 pt-3 text-[11px] text-muted">
          <span>{filtered.length.toLocaleString()} leads. Archived leads are greyed. Click a name to open the lead…</span>
          <span className="flex items-center gap-2">
            <button type="button" disabled={cur === 0} onClick={() => setPage(cur - 1)} className="rounded-md border border-line px-2 py-1 disabled:opacity-40">Prev</button>
            Page {cur + 1} of {pages}
            <button type="button" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)} className="rounded-md border border-line px-2 py-1 disabled:opacity-40">Next</button>
          </span>
        </div>
      </Card>
    </>
  )
}
