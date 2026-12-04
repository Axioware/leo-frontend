import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { endOfDay, endOfMonth, endOfWeek, format, startOfDay, startOfMonth, startOfWeek } from 'date-fns'
import { ReportTable, downloadCsv, type ReportColumn } from '@/components/management/ReportTable'
import { formatDuration } from '@/lib/format'
import { commsUsers, CURRENT_COMMS_USER, userById } from '@/mocks/comms/lines'
import { DEMO_NOW } from '@/mocks/now'
import { useDialerStore } from '@/stores/dialer.store'
import type { DialerSession } from '@/types/comms'

type Range = 'today' | 'week' | 'month' | 'custom'
const ranges: Record<Exclude<Range, 'custom'>, [Date, Date]> = { today: [startOfDay(DEMO_NOW), endOfDay(DEMO_NOW)], week: [startOfWeek(DEMO_NOW), endOfWeek(DEMO_NOW)], month: [startOfMonth(DEMO_NOW), endOfMonth(DEMO_NOW)] }
const sel = 'h-9 rounded-lg border border-line bg-surface px-3 text-xs'

function OutcomeBar({ s }: { s: DialerSession }) {
  const total = Object.values(s.outcomes).reduce((a, b) => a + (b ?? 0), 0) || 1
  const colors: Record<string, string> = { interested: '#22c55e', not_interested: '#ef4444', call_back: '#f59e0b', voicemail: '#60a5fa', no_answer: '#475569', wrong_number: '#a855f7', dnc: '#dc2626', skipped: '#64748b' }
  return <span className="flex h-2 w-28 overflow-hidden rounded-full bg-ink/10" role="img" aria-label="Outcome breakdown">{Object.entries(s.outcomes).map(([k, v]) => <span key={k} title={`${k}: ${v}`} style={{ width: `${((v ?? 0) / total) * 100}%`, background: colors[k] }} />)}</span>
}

export function DialerHistoryTab() {
  const sessions = useDialerStore((s) => s.sessions)
  const [rep, setRep] = useState<string>(CURRENT_COMMS_USER)
  const [range, setRange] = useState<Range>('month')
  const [custom, setCustom] = useState({ from: '2026-11-01', to: '2026-12-02' })
  const [from, to] = range === 'custom' ? [startOfDay(new Date(`${custom.from}T00:00`)), endOfDay(new Date(`${custom.to}T00:00`))] : ranges[range]
  const rows = useMemo(() => sessions.filter((s) => (rep === 'all' || s.repId === rep) && s.at >= from.getTime() && s.at <= to.getTime()).sort((a, b) => b.at - a.at), [sessions, rep, from, to])
  const cols: ReportColumn<DialerSession>[] = [
    { key: 'at', header: 'Date', cell: (s) => format(s.at, 'MMM d, h:mm a'), csv: (s) => format(s.at, 'yyyy-MM-dd HH:mm') },
    { key: 'rep', header: 'Rep', cell: (s) => userById(s.repId)?.name ?? s.repId, csv: (s) => userById(s.repId)?.name ?? s.repId },
    { key: 'list', header: 'List', cell: (s) => s.list, csv: (s) => s.list },
    { key: 'lines', header: 'Lines', align: 'right', cell: (s) => s.lines, csv: (s) => s.lines },
    { key: 'dials', header: 'Dials', align: 'right', cell: (s) => s.dials, csv: (s) => s.dials },
    { key: 'conv', header: 'Conversations', align: 'right', cell: (s) => s.conversations, csv: (s) => s.conversations },
    { key: 'vm', header: 'Voicemails', align: 'right', cell: (s) => s.voicemails, csv: (s) => s.voicemails },
    { key: 'talk', header: 'Talk time', align: 'right', cell: (s) => formatDuration(s.talkSec), csv: (s) => s.talkSec },
    { key: 'out', header: 'Outcomes', cell: (s) => <OutcomeBar s={s} />, csv: (s) => JSON.stringify(s.outcomes) },
  ]
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Rep" value={rep} onChange={(e) => setRep(e.target.value)} className={sel}><option value={CURRENT_COMMS_USER}>Me</option><option value="all">All reps</option>{commsUsers.filter((u) => u.id !== CURRENT_COMMS_USER).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
        <select aria-label="Date range" value={range} onChange={(e) => setRange(e.target.value as Range)} className={sel}><option value="today">Today</option><option value="week">This week</option><option value="month">This month</option><option value="custom">Custom</option></select>
        {range === 'custom' && <><input type="date" aria-label="From" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className={sel} /><input type="date" aria-label="To" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className={sel} /></>}
        <span className="ml-auto flex items-center gap-3">
          {rows.length === 0 && <span className="text-xs text-danger">No sessions in this range</span>}
          <button type="button" onClick={() => downloadCsv('dialer-history', cols.map((c) => c.header), rows.map((r) => cols.map((c) => c.csv(r))))} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10"><Download className="size-3.5" aria-hidden />Export CSV</button>
        </span>
      </div>
      <div className="rounded-xl border border-line bg-surface py-3">
        <ReportTable columns={cols} rows={rows} rowKey={(s) => s.id} toolbar={false} emptyMessage={`No sessions ${range === 'month' ? 'this month' : 'in this range'}. Sessions you run show up here.`} />
      </div>
    </div>
  )
}
