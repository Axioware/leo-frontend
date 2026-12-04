import { useState } from 'react'
import { Activity as ActivityIcon, Phone } from 'lucide-react'
import { format } from 'date-fns'
import { useSearchParams } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DateRangeSelect } from '@/components/management/DateRangeSelect'
import { LiveCallCard } from '@/components/management/LiveCallCard'
import { PersonAvatar } from '@/components/management/PersonAvatar'
import { ReportTable, type ReportColumn } from '@/components/management/ReportTable'
import { SectionCard } from '@/components/management/SectionCard'
import { PageBand } from '@/components/page/PageBand'
import { PageBody } from '@/components/page/PageBody'
import { PageContainer } from '@/components/page/PageContainer'
import { SegmentedControl } from '@/components/ui-shared/SegmentedControl'
import { Skeleton } from '@/components/ui/skeleton'
import { RotationList, useRotationOrders } from '@/features/management/activity/Rotation'
import { useManagementQuery } from '@/features/management/hooks'
import { selectDistribution, selectDistributionLog, selectTeamActivity, type TeamActivityRow } from '@/features/management/selectors/activity'
import { formatDuration, formatNumber, formatPercent } from '@/lib/format'
import { resolveRangeValue, type RangeValue } from '@/lib/date-ranges'
import { personName } from '@/mocks/management/people'
import type { Lead } from '@/mocks/management/types'

const COLORS = ['#60a5fa', '#22c55e', '#f59e0b', '#c084fc', '#f472b6', '#2dd4bf', '#fb923c']
const rv = (preset: RangeValue['preset']): RangeValue => ({ preset })

function LivePanel() {
  const [params] = useSearchParams()
  const demo = import.meta.env.DEV && params.get('demoLive') === '1'
  return (
    <SectionCard title="Live calls" eyebrow description="Calls appear here in real time, listen, whisper, or barge in.">
      {demo ? (
        <LiveCallCard repId="jordan" repName={personName('jordan')} leadName="Casey Alder" direction="Outbound" />
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-ink/5 text-muted"><Phone className="size-5" aria-hidden /></span>
          <p className="text-sm font-medium">No live calls right now</p>
          <p className="text-xs text-muted">Calls appear here in real time, listen, whisper, or barge in.</p>
        </div>
      )}
    </SectionCard>
  )
}

function DistributionCheck() {
  const [range, setRange] = useState<RangeValue>(rv('today'))
  const [view, setView] = useState<'shares' | 'breakdown'>('shares')
  const orders = useRotationOrders()
  const r = resolveRangeValue(range)
  const q = useManagementQuery(['distribution', r.start.getTime(), r.end.getTime(), JSON.stringify(orders)], (d) => selectDistribution(d, r, orders))
  return (
    <SectionCard title="Distribution check · what the rotation actually handed out" eyebrow actions={<><SegmentedControl label="View" value={view} onChange={setView} options={[{ value: 'shares', label: 'Shares' }, { value: 'breakdown', label: 'Breakdown' }]} /><DateRangeSelect variant="activity" value={range} onChange={setRange} label="Distribution check range" /></>}>
      {!q.data ? <Skeleton className="h-40" /> : (
        <div className="space-y-6">
          {q.data.map((d) => (
            <div key={d.rotation}>
              <p className="mb-2 text-xs font-medium">{d.rotation} <span className="text-muted">round robin</span></p>
              {d.total === 0 ? <p className="text-xs text-muted">No form leads in this range.</p> : view === 'shares' ? (
                <div className="h-[90px]" role="img" aria-label={`${d.rotation} shares`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart layout="vertical" data={[Object.fromEntries(d.rows.map((x) => [x.name, Math.round(x.share * 1000) / 10]))]} margin={{ left: 0, right: 8, top: 0, bottom: 0 }}>
                      <CartesianGrid stroke="rgba(255,255,255,0.06)" horizontal={false} />
                      <XAxis type="number" domain={[0, 100]} tick={{ fill: '#a7a7af', fontSize: 10 }} tickFormatter={(v: number) => `${v}%`} axisLine={false} tickLine={false} />
                      <YAxis type="category" hide />
                      <Tooltip contentStyle={{ background: '#1d2027', border: '1px solid #2c2c34', borderRadius: 8, fontSize: 11 }} formatter={(v) => `${v}%`} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      {d.rows.map((x, i) => <Bar key={x.repId} dataKey={x.name} stackId="s" fill={COLORS[i % COLORS.length]} isAnimationActive={false} />)}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <table className="w-full text-left text-xs"><thead><tr className="text-thead"><th className="p-2">Rep</th><th className="p-2 text-right">Leads handed</th><th className="p-2 text-right">% of total</th><th className="p-2 text-right">Expected %</th></tr></thead>
                  <tbody>{d.rows.map((x) => <tr key={x.repId} className="border-t border-line"><td className="p-2">{x.name}</td><td className="p-2 text-right tabular-nums">{x.leads}</td><td className="p-2 text-right tabular-nums">{formatPercent(x.share)}</td><td className="p-2 text-right tabular-nums text-muted">{formatPercent(x.expected)}</td></tr>)}</tbody></table>
              )}
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  )
}

function TeamActivity() {
  const [range, setRange] = useState<RangeValue>(rv('wtd'))
  const r = resolveRangeValue(range)
  const q = useManagementQuery(['team-activity', r.start.getTime(), r.end.getTime()], (d) => selectTeamActivity(d, r))
  const cols: ReportColumn<TeamActivityRow>[] = [
    { key: 'n', header: 'Teammate', cell: (t) => <span className="flex items-center gap-2"><PersonAvatar id={t.repId} size={20} />{t.name}</span>, csv: (t) => t.name },
    { key: 'in', header: 'Inbound', align: 'right', cell: (t) => t.inbound || '—', csv: (t) => t.inbound },
    { key: 'd', header: 'Dials', align: 'right', cell: (t) => t.dials || '—', csv: (t) => t.dials },
    { key: 't', header: 'Talk time', align: 'right', cell: (t) => (t.talkSec ? formatDuration(t.talkSec) : '—'), csv: (t) => t.talkSec },
    { key: 's', header: 'Speed', align: 'right', cell: (t) => (t.speedMin != null ? formatDuration(t.speedMin * 60) : '—'), csv: (t) => t.speedMin ?? '' },
    { key: 'v', header: 'Voicemails*', align: 'right', cell: (t) => t.voicemails || '—', csv: (t) => t.voicemails },
    { key: 'x', header: 'Texts', align: 'right', cell: (t) => t.texts || '—', csv: (t) => t.texts },
    { key: 'o', header: 'Offers', align: 'right', cell: (t) => t.offers || '—', csv: (t) => t.offers },
    { key: 'c', header: 'Contracts', align: 'right', cell: (t) => t.contracts || '—', csv: (t) => t.contracts },
  ]
  return (
    <SectionCard title="Team activity" eyebrow actions={<DateRangeSelect variant="activity" value={range} onChange={setRange} label="Team activity range" />} bodyClassName="px-0 py-4">
      {!q.data ? <Skeleton className="m-5 h-40" /> : (
        <>
          <ReportTable columns={cols} rows={q.data.rows} rowKey={(t) => t.repId} toolbar={false} emptyMessage="No activity in this range yet." />
          <div className="space-y-1 px-5 pt-3 text-[10.5px] text-muted-2"><p>*Verified by call review of the recording.</p>{q.data.hidden > 0 && <p>{formatNumber(q.data.hidden)} teammate{q.data.hidden === 1 ? '' : 's'} with no activity hidden.</p>}</div>
        </>
      )}
    </SectionCard>
  )
}

function DistributionLog() {
  const [range, setRange] = useState<RangeValue>(rv('wtd'))
  const r = resolveRangeValue(range)
  const q = useManagementQuery(['dist-log', r.start.getTime(), r.end.getTime()], (d) => selectDistributionLog(d, r))
  const cols: ReportColumn<Lead>[] = [
    { key: 't', header: 'Time', cell: (l) => format(new Date(l.createdAt), 'MMM d, h:mm a'), csv: (l) => format(new Date(l.createdAt), 'yyyy-MM-dd HH:mm') },
    { key: 'l', header: 'Lead', cell: (l) => `${l.address}, ${l.city}`, csv: (l) => l.address },
    { key: 'f', header: 'Came from', cell: (l) => l.cameInBy, csv: (l) => l.cameInBy },
    { key: 'w', header: 'Went to', cell: (l) => (l.repId ? <span className="flex items-center gap-2"><PersonAvatar id={l.repId} size={20} />{personName(l.repId)}</span> : <span className="flex items-center gap-2 italic text-muted"><PersonAvatar id={null} size={20} />Unclaimed</span>), csv: (l) => personName(l.repId) },
    { key: 'r', header: 'Rotation', cell: (l) => <span className="rounded-full bg-ink/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase text-muted">{l.rotation ?? 'No rotation'}</span>, csv: (l) => l.rotation ?? 'No rotation' },
  ]
  return (
    <SectionCard title="Lead distribution log · every lead that came in, and where it went" eyebrow actions={<DateRangeSelect variant="activity" value={range} onChange={setRange} label="Distribution log range" />} bodyClassName="px-0 py-4">
      {!q.data ? <Skeleton className="m-5 h-40" /> : <ReportTable columns={cols} rows={q.data} rowKey={(l) => l.id} toolbar={false} emptyMessage="No leads in this range." />}
    </SectionCard>
  )
}

export default function ActivityPage() {
  return (
    <PageContainer>
      <PageBand icon={ActivityIcon} title="Activity" subtitle="Live calls plus each teammate's dials, talk time, offers and contracts" />
      <PageBody>
        <LivePanel />
        <SectionCard title="Up next for a lead · acquisitions distribution" eyebrow actions={<span className="text-[11px] text-muted">Drag or use the arrows to reorder</span>}><RotationList /></SectionCard>
        <DistributionCheck />
        <TeamActivity />
        <DistributionLog />
      </PageBody>
    </PageContainer>
  )
}
