import { formatDistanceStrict } from 'date-fns'
import { statusLabel, statusStyle } from '@/components/blast/status'
import { DEMO_NOW } from '@/mocks/now'
import { cn } from '@/lib/utils'
import type { Buyer, CampaignRecipient } from '@/types/comms'

export interface ResponseRow { campaignId: string; recipient: CampaignRecipient; buyer: Buyer }

export function ResponsesTable({ rows, onOpen }: { rows: ResponseRow[]; onOpen: (r: ResponseRow) => void }) {
  if (rows.length === 0) return <p className="p-8 text-center text-xs text-muted">No responses match these filters.</p>
  const ago = (t: number | null) => (t ? formatDistanceStrict(t, DEMO_NOW, { addSuffix: true }) : '—')
  return (
    <>
      <div className="hidden overflow-x-auto rounded-xl border border-line bg-surface md:block">
        <table className="w-full text-left text-[11.5px]"><thead className="bg-thead-bg"><tr>{['Buyer', 'Company', 'Status', 'Last reply', 'Time', 'Follow-up', ''].map((h) => <th key={h} scope="col" className="text-thead p-2">{h}</th>)}</tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={`${r.campaignId}${r.buyer.id}`} className="border-t border-line hover:bg-ink/[0.03]"><td className="p-2 font-medium">{r.buyer.name}</td><td className="p-2 text-muted">{r.buyer.company}</td>
              <td className="p-2"><span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold', statusStyle[r.recipient.status])}>{statusLabel[r.recipient.status]}</span></td>
              <td className="max-w-[220px] truncate p-2 text-muted">{r.recipient.lastReply ?? '—'}</td><td className="p-2 text-muted">{ago(r.recipient.repliedAt)}</td><td className="p-2 text-muted">{r.recipient.followUp}</td>
              <td className="p-2"><button type="button" onClick={() => onOpen(r)} className="text-brand hover:underline">Open thread</button></td></tr>
          ))}</tbody></table>
      </div>
      <ul className="space-y-2 md:hidden">{rows.map((r) => (
        <li key={`${r.campaignId}${r.buyer.id}`} className="rounded-xl border border-line bg-surface p-3 text-xs"><p className="flex items-center gap-2 font-semibold">{r.buyer.name}<span className={cn('ml-auto rounded-full px-2 py-0.5 text-[10px]', statusStyle[r.recipient.status])}>{statusLabel[r.recipient.status]}</span></p>
          <p className="text-muted">{r.recipient.lastReply ?? 'No reply'} · {r.recipient.followUp}</p><button type="button" onClick={() => onOpen(r)} className="mt-1 text-brand">Open thread</button></li>
      ))}</ul>
    </>
  )
}
