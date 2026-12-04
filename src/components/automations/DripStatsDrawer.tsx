import { useUiStore } from '@/stores/ui.store'
import { useState } from 'react'
import { Info } from 'lucide-react'
import { DrawerSheet } from '@/components/admin/DrawerSheet'
import { SegmentedField } from '@/components/admin/SegmentedField'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { dripStats } from '@/mocks/admin'
import type { Drip } from '@/types/admin'

const tips: Record<string, string> = { Blocked: 'Stopped before sending: opted out, outside hours or a bad number.', Failed: 'The carrier rejected the message.', Replied: 'The seller texted back after this message.', 'Reply rate': 'Replies divided by messages sent.', 'Opted out': 'The seller replied STOP.' }
const th = (l: string) => <th key={l} scope="col" className="text-thead p-2 text-right whitespace-nowrap">{tips[l] ? <Tooltip><TooltipTrigger render={<span className="inline-flex cursor-help items-center gap-1" />}>{l}<Info className="size-3" aria-hidden /></TooltipTrigger><TooltipContent>{tips[l]}</TooltipContent></Tooltip> : l}</th>

export function DripStatsDrawer({ drip, open, onClose }: { drip: Drip; open: boolean; onClose: () => void }) {
  const toast = useUiStore((s) => s.showToast)
  const [range, setRange] = useState<'7d' | '30d' | 'all'>('30d')
  const [q, setQ] = useState('')
  if (!open) return null
  const s = dripStats(drip, range)
  const rows = s.rows.filter((r) => !q || r.preview.toLowerCase().includes(q.toLowerCase()) || r.label.toLowerCase().includes(q.toLowerCase()))
  return (
    <DrawerSheet open onOpenChange={(o) => !o && onClose()} title="Campaign stats" description={drip.name}>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">
        <SegmentedField label="Range" value={range} onChange={setRange} options={[{ value: '7d', label: 'Last 7 days' }, { value: '30d', label: 'Last 30 days' }, { value: 'all', label: 'All time' }]} />
        <input aria-label="Search leads" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search leads or messages" className="h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs" />
        <p className="text-xs">{s.totals.sent} sent · {s.totals.delivered} delivered · {s.totals.blocked} blocked · {s.totals.replied} replied · {s.totals.optedOut} opted out · Reply rate {s.totals.rate.toFixed(1)}%</p>
        <p className="text-xs text-muted">Leads now: {s.leads.active} active · {s.leads.paused} paused after a reply · {s.leads.handed} handed to the team · {s.leads.finished} finished · {s.leads.stopped} stopped</p>
        <div className="overflow-x-auto rounded-lg border border-line"><table className="w-full text-left text-[11px]"><caption className="sr-only">Per-step stats</caption>
          <thead className="bg-thead-bg"><tr><th scope="col" className="text-thead p-2">Message</th>{['Sent', 'Delivered', 'Blocked', 'Failed', 'Replied', 'Reply rate', 'Opted out'].map(th)}</tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.label} className="border-t border-line"><td className="max-w-[200px] p-2"><b>{r.label}</b>{r.blocked > 0 && <button type="button" onClick={() => toast('Simulated: blocked messages are held back for opted-out numbers. Nothing was sent.')} className="ml-2 text-brand">{r.blocked} not sent</button>}<span className="block truncate text-muted">{r.preview}</span></td>
              {[r.sent, r.delivered, r.blocked, r.failed, r.replied, `${r.sent ? ((r.replied / r.sent) * 100).toFixed(1) : 0}%`, r.optedOut].map((v, i) => <td key={i} className="p-2 text-right tabular-nums">{v}</td>)}</tr>
          ))}</tbody></table></div>
      </div>
    </DrawerSheet>
  )
}
