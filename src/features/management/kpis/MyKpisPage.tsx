import { useState } from 'react'
import { Phone, Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import { DateRangeSelect } from '@/components/management/DateRangeSelect'
import { DeltaBadge } from '@/components/management/DeltaBadge'
import { FunnelBars } from '@/components/management/FunnelBars'
import { InfoPopover } from '@/components/management/InfoPopover'
import { MetricTile } from '@/components/management/MetricTile'
import { ProgressBar } from '@/components/management/ProgressBar'
import { SectionCard } from '@/components/management/SectionCard'
import { SemiGauge } from '@/components/management/SemiGauge'
import { TeamPlaceRing } from '@/components/management/TeamPlaceRing'
import { PageBand } from '@/components/page/PageBand'
import { PageBody } from '@/components/page/PageBody'
import { PageContainer } from '@/components/page/PageContainer'
import { FilterSelect } from '@/components/ui-shared/FilterSelect'
import { StatCard } from '@/components/ui-shared/StatCard'
import { Skeleton } from '@/components/ui/skeleton'
import { useManagementQuery } from '@/features/management/hooks'
import { bandColor, selectKpis, type LtcGauge, type PacingCard } from '@/features/management/selectors/kpis'
import { formatCurrency, formatDuration, formatNumber } from '@/lib/format'
import { formatRangeLabel, resolveRangeValue, type RangeValue } from '@/lib/date-ranges'
import { acqReps, CURRENT_USER_ID, personById } from '@/mocks/management/people'
import { DEMO_NOW } from '@/mocks/now'
import { useGoalsStore } from '@/stores/goals.store'

const bandLabel = { Elite: 'ELITE', Great: 'GREAT', Good: 'GOOD', OK: 'OK', Poor: 'POOR', Bad: 'BAD', None: 'NO CONTRACTS' } as const

function GaugeCard({ title, info, g }: { title: string; info: string; g: LtcGauge }) {
  const color = bandColor[g.band]
  return (
    <div className="rounded-xl border border-line bg-surface p-4 text-center">
      <p className="text-eyebrow flex items-center justify-center gap-1.5">{title} <InfoPopover text={info} label={`About ${title}`} /></p>
      <SemiGauge fill={g.fill} color={color} center={g.ratio != null ? `1:${Math.round(g.ratio)}` : '—'} label={`${title}: ${bandLabel[g.band]}`} />
      <p className="text-[11px] font-bold tracking-wider" style={{ color }}>{bandLabel[g.band]}</p>
      <p className="mt-1 text-[11px] text-muted">{g.netLeads} net {g.netLeads === 1 ? 'lead' : 'leads'} · {g.contracts} {g.contracts === 1 ? 'contract' : 'contracts'}</p>
    </div>
  )
}

const paceColor = { 'on-pace': 'text-success', behind: 'text-danger', ahead: 'text-brand' } as const
const paceLabel = { 'on-pace': 'On pace', behind: 'Behind', ahead: 'Ahead' } as const

function PaceCard({ title, c }: { title: string; c: PacingCard }) {
  const goal = Math.round(c.goal * 10) / 10
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="text-eyebrow">{title}</p>
      <p className="mt-2 flex items-baseline gap-2"><span className="font-numerals !text-[34px]">{c.actual}</span><span className="text-sm text-muted">/ {goal} contracts</span></p>
      <ProgressBar className="mt-3" value={c.actual} max={Math.max(goal, 0.1)} pace={c.paceTarget} label={title} />
      <p className={`mt-2 text-[11px] ${paceColor[c.status]}`}>{paceLabel[c.status]} — pace target {c.paceTarget.toFixed(1)} by day {c.day} of {c.days}</p>
    </div>
  )
}

function Footnotes() {
  const h = 'font-semibold text-muted'
  return (
    <div className="grid gap-x-8 gap-y-3 text-[10.5px] leading-relaxed text-muted-2 md:grid-cols-2">
      <p><span className={h}>Lead → contract bands (net leads per contract), around a 1:20 goal. </span>Elite under 1:13 · Great 1:13–1:17 · Good 1:17–1:20 · OK 1:20–1:23 · Poor 1:23–1:27 · Bad 1:27+. Lower is better; other goals reuse the same offsets.</p>
      <p><span className={h}>Pacing. </span>Pace target = goal × days elapsed ÷ days in the period. Half a contract either side reads as on pace. A rep's goal is the monthly team target divided by the number of acquisitions seats.</p>
      <p><span className={h}>Team place. </span>The ring fills the inverse of the percentile among acquisitions reps: top 25% green, 26–70% amber, below that red.</p>
      <p><span className={h}>Balances. </span>In Escrow, Revenue In Escrow, cash deals and novation counts are what is on the desk right now, so they ignore the date range.</p>
    </div>
  )
}

export default function MyKpisPage() {
  const [rangeValue, setRangeValue] = useState<RangeValue>({ preset: 'this-month' })
  const [who, setWho] = useState('me')
  const repId = who === 'me' ? CURRENT_USER_ID : who
  const range = resolveRangeValue(rangeValue)
  const goals = useGoalsStore((s) => s.goals)
  const query = useManagementQuery(['kpis', range.start.getTime(), range.end.getTime(), repId, JSON.stringify(goals)], (d) => selectKpis(d, range, repId, goals))
  const k = query.data
  const person = personById(repId)?.name ?? 'Me'
  const dash = (n: number, f: (n: number) => string) => (n > 0 ? f(n) : '—')

  return (
    <PageContainer>
      <PageBand
        icon={Target} title="My KPIs" showStatus subtitle={`${person} - ${formatRangeLabel(range)}`}
        actions={
          <>
            <DateRangeSelect value={rangeValue} onChange={setRangeValue} />
            <FilterSelect label="Whose KPIs to show" value={who} onChange={(e) => setWho(e.target.value)}>
              <option value="me">Me</option>
              {acqReps.filter((r) => !r.isYou).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </FilterSelect>
          </>
        }
      />
      <PageBody>
        {!k ? (
          <div className="space-y-4" aria-busy="true"><Skeleton className="h-96 rounded-2xl" /><Skeleton className="h-56 rounded-xl" /></div>
        ) : (
          <>
            <div className="space-y-4 rounded-2xl border border-line bg-surface/40 p-4">
              <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
                <div className="space-y-4">
                  <GaugeCard title="LTC · Trailing 30 days" info="Net leads per contract over the last 30 days. Lower is better." g={k.gauge30} />
                  <GaugeCard title="LTC · This week" info="Net leads per contract so far this week (Sunday start)." g={k.gaugeWeek} />
                  <p className="text-center text-[10.5px] text-muted-2">Goal 1:{k.gauge30.goal}, Everyone's. Set in <Link to="/reports?s=goals" className="text-brand hover:underline">Reports → Goals</Link>.</p>
                </div>
                <div className="space-y-4">
                  <div className="rounded-xl border border-line bg-surface p-4"><FunnelBars rows={k.funnel} /></div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <PaceCard title={`Contracts in ${format(DEMO_NOW, 'MMMM')}`} c={k.month} />
                    <PaceCard title={`Contracts in Q${Math.floor(DEMO_NOW.getMonth() / 3) + 1}`} c={k.quarter} />
                  </div>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <StatCard label="Deals in escrow" value={dash(k.balances.dealsInEscrow, formatNumber)} info="Right now, not the range." />
                <StatCard label="In escrow" value={dash(k.balances.inEscrow, formatCurrency)} info="Fees on deals in escrow right now." />
                <StatCard label="Revenue in escrow" value={dash(k.balances.revenueInEscrow, formatCurrency)} info="Sale price on deals in escrow right now." />
                <StatCard
                  label="Closed" value={dash(k.closed.count, formatNumber)}
                  footnote={k.closed.deltaPct != null && <span className="flex items-center gap-2"><DeltaBadge pct={k.closed.deltaPct} /> {k.closed.deltaPct < 0 ? 'down' : 'up'} on the previous period</span>}
                />
                <StatCard label="Profit" value={dash(k.profit, formatCurrency)} />
                <StatCard label="Revenue closed" value={dash(k.revenue, formatCurrency)} />
              </div>
              {k.place && <TeamPlaceRing percentile={k.place.percentile} rank={k.place.rank} of={k.place.of} />}
            </div>
            <SectionCard title="Activity" icon={Phone} description="What you did, counted from the phone system and the inbox, never moved by a reassignment.">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <MetricTile label="1st touch" value={k.activity.firstTouchMin != null ? formatDuration(k.activity.firstTouchMin * 60) : '—'} footnote={`over ${k.activity.leadsMeasured} leads measured`} />
                <MetricTile label="Calls" value={dash(k.activity.calls, formatNumber)} />
                <MetricTile label="Dials" value={dash(k.activity.dials, formatNumber)} />
                <MetricTile label="Talk time" value={dash(k.activity.talkSec, formatDuration)} />
                <MetricTile label="Avg talk time" value={dash(k.activity.avgTalkSec, formatDuration)} />
                <MetricTile label="Voicemails left" value={dash(k.activity.voicemails, formatNumber)} />
                <MetricTile label="Texts sent" value={dash(k.activity.texts, formatNumber)} />
                <MetricTile label="Emails sent" value={dash(k.activity.emails, formatNumber)} />
              </div>
            </SectionCard>
            <Footnotes />
          </>
        )}
      </PageBody>
    </PageContainer>
  )
}
