import { format } from 'date-fns'
import { Link } from 'react-router-dom'
import type { Delivery, Webhook } from '@/types/admin'

export function DeliveryLogTable({ rows, hooks, limit }: { rows: Delivery[]; hooks: Webhook[]; limit?: number }) {
  const shown = [...rows].sort((a, b) => b.at - a.at).slice(0, limit ?? 100)
  if (shown.length === 0) return <p className="p-6 text-center text-xs text-muted">Nothing came in during the last 7 days.</p>
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface"><table className="w-full text-left text-[11.5px]"><caption className="sr-only">Delivery log</caption>
      <thead className="bg-thead-bg"><tr>{['Received', 'Webhook', 'Status', 'Who', 'UTM', ''].map((h) => <th key={h} scope="col" className="text-thead p-2">{h}</th>)}</tr></thead>
      <tbody>{shown.map((r) => (
        <tr key={r.id} className="border-t border-line"><td className="p-2 whitespace-nowrap">{format(r.at, 'MMM d, h:mm a')}</td><td className="p-2">{hooks.find((h) => h.id === r.webhookId)?.name ?? 'Deleted endpoint'}</td>
          <td className="p-2"><span className="rounded-full bg-success/15 px-2 py-0.5 text-[10px] text-success">{r.status}</span></td><td className="p-2">{r.who}<span className="block text-[10px] text-muted">{r.phone} · {r.address}</span></td><td className="p-2 text-muted">{r.source}</td>
          <td className="p-2">{r.leadId && <Link to={`/leads/${r.leadId}`} className="text-brand hover:underline">Open lead →</Link>}</td></tr>
      ))}</tbody></table></div>
  )
}
