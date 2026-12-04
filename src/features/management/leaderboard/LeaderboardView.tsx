import { useState } from 'react'
import { Banknote, Home, Pencil, Trophy, TrendingUp, Handshake } from 'lucide-react'
import { InfoPopover } from '@/components/management/InfoPopover'
import { InlineNumberLink } from '@/components/management/RecordsDialog'
import { ProgressBar } from '@/components/management/ProgressBar'
import { RankBadge } from '@/components/management/RankBadge'
import { SectionCard } from '@/components/management/SectionCard'
import { Card } from '@/components/ui-shared/Card'
import { EmptyState } from '@/components/ui-shared/EmptyState'
import { SegmentedControl } from '@/components/ui-shared/SegmentedControl'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency, formatRatio, pluralize } from '@/lib/format'
import { isCurrentMonth, type DateRange } from '@/lib/date-ranges'
import { leadRecords } from '@/features/management/selectors/records'
import type { LeaderboardData } from '@/features/management/selectors/leaderboard'
import { cn } from '@/lib/utils'

const statusText = { 'on-pace': 'On track', behind: 'Behind', ahead: 'Ahead' } as const
const statusColor = { 'on-pace': 'text-success', behind: 'text-danger', ahead: 'text-brand' } as const
const dotColor = { 'on-pace': 'bg-success', behind: 'bg-danger', ahead: 'bg-brand' } as const

function TargetEditor({ target, onSave }: { target: number; onSave: (n: number) => void }) {
  const [draft, setDraft] = useState(String(target))
  const [open, setOpen] = useState(false)
  const n = Number(draft)
  const valid = Number.isFinite(n) && n > 0
  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (o) setDraft(String(target)) }}>
      <PopoverTrigger className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-muted hover:bg-ink/10 hover:text-ink" aria-label="Edit monthly contract target">
        target {target} <Pencil className="size-3" aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-56 border border-line bg-surface p-3">
        <label className="text-eyebrow" htmlFor="target-input">Monthly contract target</label>
        <input id="target-input" type="number" min={1} value={draft} onChange={(e) => setDraft(e.target.value)} className="h-9 w-full rounded-lg border border-line bg-paper px-3 text-sm" />
        <button type="button" disabled={!valid} onClick={() => { onSave(n); setOpen(false) }} className="h-8 rounded-lg bg-brand-strong text-xs font-medium text-white disabled:opacity-50">Save</button>
      </PopoverContent>
    </Popover>
  )
}

interface KpiRowProps {
  data: LeaderboardData
  range: DateRange
  monthlyTarget: number
  onTarget: (n: number) => void
  basis: 'net' | 'gross'
  onBasis: (b: 'net' | 'gross') => void
}

export function KpiRow({ data, monthlyTarget, onTarget, basis, onBasis }: KpiRowProps) {
  const targetShown = Number.isInteger(data.target) ? data.target : Math.round(data.target * 10) / 10
  return (
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,0.85fr))]">
      <Card glow="gold">
        <div className="flex items-center justify-between">
          <span className="text-eyebrow">Contracts</span>
          <TargetEditor target={monthlyTarget} onSave={onTarget} />
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="font-numerals text-gold">{data.contracts}</span>
          <span className="text-sm text-muted">/ {targetShown}</span>
        </div>
        <ProgressBar className="mt-3" value={data.contracts} max={Math.max(1, data.target)} pace={data.pace.paceTarget} barClassName="bg-gold" label="Contracts progress" />
        <p className={cn('mt-3 flex items-center gap-1.5 text-[11px]', statusColor[data.pace.status])}>
          <span className={cn('size-2 rounded-full', dotColor[data.pace.status])} aria-hidden />
          {statusText[data.pace.status]} · {data.pace.paceTarget.toFixed(1)} due by now
          <InfoPopover label="About pacing" text="Pace target = target × days elapsed ÷ days in the range. Within half a contract of pace reads as on track." />
        </p>
      </Card>
      <Card>
        <div className="flex items-center gap-1.5"><span className="text-eyebrow">Cost / contract</span><InfoPopover text="Ad spend in the range divided by contracts signed in the range." /></div>
        <div className="font-numerals mt-3">{data.costPerContract != null ? formatCurrency(data.costPerContract) : '—'}</div>
        <p className="mt-2 text-[11px] text-muted">{formatCurrency(data.spend)} spend · From your linked ad accounts, day by day</p>
      </Card>
      <Card>
        <div className="flex items-center justify-between gap-2">
          <span className="text-eyebrow flex items-center gap-1.5">Lead → contract <InfoPopover text="Leads needed for one contract. Lower is better. Net excludes leads marked excluded; gross counts every lead." /></span>
        </div>
        <div className="font-numerals mt-3">{data.ltc != null ? formatRatio(data.ltc, 1) : '—'}</div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-muted">{basis === 'net' ? pluralize(data.netLeads, 'net lead') : pluralize(data.grossLeads, 'lead')}</p>
          <SegmentedControl label="Ratio basis" value={basis} onChange={onBasis} options={[{ value: 'net', label: 'Net' }, { value: 'gross', label: 'Gross' }]} />
        </div>
      </Card>
      <Card>
        <div className="flex items-center gap-1.5"><span className="text-eyebrow">In escrow</span><InfoPopover text="Fees on deals in escrow right now. Not limited by the date range." /></div>
        <div className="font-numerals mt-3">{formatCurrency(data.inEscrow.fees)}</div>
        <p className="mt-2 text-[11px] text-muted">{pluralize(data.inEscrow.deals, 'deal')} · {formatCurrency(data.inEscrow.fees)} in fees</p>
      </Card>
      <Card>
        <div className="flex items-center gap-1.5"><span className="text-eyebrow">Profit</span><InfoPopover text="Assignment fees on deals that closed in the range." /></div>
        <div className="font-numerals mt-3 text-success">{formatCurrency(data.profit.fees)}</div>
        <p className="mt-2 text-[11px] text-muted">{data.profit.deals ? `${pluralize(data.profit.deals, 'deal')} · ${formatCurrency(data.profit.fees)} in fees` : 'nothing closed this range'}</p>
      </Card>
    </div>
  )
}

const num = 'font-numerals !text-[16px]'
const money = (n: number) => (n > 0 ? <span className="text-success">{formatCurrency(n)}</span> : <span className="text-muted-2">$0</span>)

export function AcquisitionsBoard({ rows, range }: { rows: LeaderboardData['acq']; range: DateRange }) {
  const empty = rows.every((r) => r.contracts.length === 0)
  return (
    <SectionCard title="Acquisitions" icon={Trophy} bodyClassName="p-0">
      {empty ? (
        <EmptyState title={`No contracts yet ${isCurrentMonth(range) ? 'this month' : 'in this range'}.`} />
      ) : (
        <div className="overflow-x-auto"><table className="w-full text-left text-xs">
          <thead>
            <tr className="text-thead">
              <th className="p-3 pl-5">#</th><th className="p-3">Rep</th><th className="p-3 text-right">Leads</th><th className="p-3 text-right">Contracts</th>
              <th className="p-3 text-right"><span className="inline-flex items-center gap-1">Under MAO <InfoPopover text="Dollars the contract price came in under your maximum allowable offer." /></span></th>
              <th className="p-3 pr-5 text-right"><span className="inline-flex items-center gap-1">Profit <InfoPopover text="Assignment fees on deals closed in the range." /></span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.person.id} className={cn('border-t border-line', r.person.isYou && 'bg-brand/10')}>
                <td className="py-2 pl-5"><RankBadge rank={i + 1} /></td>
                <td className="p-3 font-numerals !text-[16px] !font-semibold">{r.person.name}{r.person.isYou && <span className="ml-1.5 font-sans text-[11px] font-medium text-brand">(you)</span>}</td>
                <td className={cn('p-3 text-right text-muted', num)}>{r.leads}</td>
                <td className={cn('p-3 text-right', num)}>
                  {r.contracts.length ? <InlineNumberLink value={r.contracts.length} records={() => leadRecords(`${r.person.name} · Contracts`, r.contracts)} /> : <span className="text-muted-2">0</span>}
                </td>
                <td className={cn('p-3 text-right', num)}>{money(r.underMao)}</td>
                <td className={cn('p-3 pr-5 text-right', num)}>{money(r.profit)}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </SectionCard>
  )
}

export function DispositionsBoard({ rows, range }: { rows: LeaderboardData['dispo']; range: DateRange }) {
  const empty = rows.every((r) => r.deals.length === 0 && r.inEscrow === 0)
  return (
    <SectionCard title="Dispositions" icon={Handshake} bodyClassName="p-0">
      {empty ? (
        <EmptyState title={`No deals ${isCurrentMonth(range) ? 'this month' : 'in this range'}.`} />
      ) : (
        <div className="overflow-x-auto"><table className="w-full text-left text-xs">
          <thead>
            <tr className="text-thead">
              <th className="p-3 pl-5">#</th><th className="p-3">Rep</th>
              <th className="p-3 text-right"><span className="inline-flex items-center gap-1">In escrow <InfoPopover text="Fees on this rep's deals in escrow right now." /></span></th>
              <th className="p-3 text-right"><span className="inline-flex items-center gap-1">Profit <InfoPopover text="Fees on this rep's deals closed in the range." /></span></th>
              <th className="p-3 pr-5 text-right">Deals</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.person.id} className="border-t border-line">
                <td className="py-3 pl-5"><RankBadge rank={i + 1} /></td>
                <td className="p-3 font-numerals !text-[17px] !font-semibold">{r.person.name}</td>
                <td className={cn('p-3 text-right', num)}>{money(r.inEscrow)}</td>
                <td className={cn('p-3 text-right', num)}>{money(r.profit)}</td>
                <td className={cn('p-3 pr-5 text-right', num)}>
                  {r.deals.length ? <InlineNumberLink value={r.deals.length} records={() => leadRecords(`${r.person.name} · Deals`, r.deals)} /> : <span className="text-muted-2">0</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </SectionCard>
  )
}

export function PipelineCard({ p }: { p: LeaderboardData['pipeline'] }) {
  const total = p.thisMonth + p.nextMonth
  const tile = (label: string, value: number, foot: string) => (
    <div className="rounded-xl border border-line bg-paper/40 p-4">
      <div className="flex items-center gap-1.5"><span className="text-eyebrow">{label}</span><InfoPopover text="Profit already closed plus deals in escrow scheduled to close in that month." /></div>
      <div className="font-numerals mt-2 !text-[34px]">{value > 0 ? formatCurrency(value) : '—'}</div>
      <p className="text-[11px] text-muted">{foot}</p>
    </div>
  )
  return (
    <SectionCard title="Pipeline" icon={TrendingUp}>
      <p className="text-eyebrow">Revenue scheduled to close</p>
      <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-ink/10" role="img" aria-label="Scheduled revenue by month">
        {total > 0 && <><div className="bg-brand-strong" style={{ width: `${(p.thisMonth / total) * 100}%` }} /><div className="bg-brand-soft/60" style={{ width: `${(p.nextMonth / total) * 100}%` }} /></>}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 text-[11px] text-muted">
        <span><span className="text-brand-strong">●</span> This month {formatCurrency(p.thisMonth)}</span>
        <span><span className="text-brand-soft">●</span> Next month {formatCurrency(p.nextMonth)}</span>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {tile(`Proj profit ${p.monthLabel}`, p.projThis, 'closed + in escrow')}
        {tile(`Proj profit ${p.nextLabel}`, p.projNext, 'next calendar month')}
        <div className="flex items-center gap-3 rounded-xl border border-line bg-paper/40 p-4">
          <Home className="size-5 text-brand" aria-hidden />
          <div><div className="font-numerals !text-[28px]">{p.novations}</div><p className="flex items-center gap-1 text-[11px] text-muted">Novations on the market <InfoPopover text="Novation deals currently listed for sale." /></p></div>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-line bg-paper/40 p-4">
          <Banknote className="size-5 text-success" aria-hidden />
          <div><div className="font-numerals !text-[28px]">{p.cash}</div><p className="text-[11px] text-muted">Cash deals in pipeline</p></div>
        </div>
      </div>
    </SectionCard>
  )
}

export function LeaderboardSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true">
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,0.85fr))]">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-36 rounded-xl" />)}</div>
      <div className="grid gap-4 @min-[1040px]:grid-cols-[1.35fr_1fr]"><Skeleton className="h-80 rounded-xl" /><Skeleton className="h-80 rounded-xl" /></div>
    </div>
  )
}

export function LeaderboardFootnote() {
  return (
    <p className="mx-auto max-w-3xl text-center text-[10px] leading-relaxed text-muted-2">
      <strong className="text-muted">Contracts</strong> are signed contracts counted on the day they were signed. <strong className="text-muted">Under MAO</strong> is how many dollars the contract price came in below the maximum allowable offer.{' '}
      <strong className="text-muted">In Escrow</strong> is fees on deals in escrow right now and ignores the date range. Ranges count whole days on the office clock, midnight to midnight.
    </p>
  )
}
