import { format } from 'date-fns'
import { MessageSquare, Mail } from 'lucide-react'
import { seedDeals } from '@/mocks/comms/deal'
import { cn } from '@/lib/utils'
import type { Campaign } from '@/types/comms'

export function campaignCounts(c: Campaign) {
  const n = (f: (s: string) => boolean) => c.recipients.filter((r) => f(r.status)).length
  const replied = n((s) => ['replied', 'interested', 'offer', 'not_interested'].includes(s))
  return { sent: c.recipients.length, delivered: n((s) => s !== 'opted_out' || true), replied, interested: n((s) => s === 'interested' || s === 'offer'), optedOut: n((s) => s === 'opted_out') }
}

export function CampaignCard({ campaign: c, selected, onSelect }: { campaign: Campaign; selected: boolean; onSelect: () => void }) {
  const deal = seedDeals.find((d) => d.id === c.dealId)
  const k = campaignCounts(c)
  const rate = k.sent ? Math.round((k.replied / k.sent) * 100) : 0
  const Icon = c.channel === 'text' ? MessageSquare : Mail
  return (
    <button type="button" aria-pressed={selected} onClick={onSelect} className={cn('w-[260px] shrink-0 rounded-xl border p-3 text-left text-xs transition-colors', selected ? 'border-brand bg-brand/10' : 'border-line bg-surface hover:bg-ink/5')}>
      <p className="flex items-center gap-1.5 font-semibold"><Icon className="size-3.5 text-brand" aria-hidden /><span className="truncate">{deal?.address ?? 'Deal'}</span></p>
      <p className="text-[10px] text-muted">Sent {format(c.sentAt, 'MMM d')}</p>
      <dl className="mt-2 grid grid-cols-5 gap-1 text-center">{([['Sent', k.sent], ['Deliv.', k.delivered], ['Replied', k.replied], ['Interest', k.interested], ['Opt out', k.optedOut]] as const).map(([l, v]) => <div key={l}><dd className="text-sm font-semibold tabular-nums">{v}</dd><dt className="text-[8px] text-muted uppercase">{l}</dt></div>)}</dl>
      <div className="mt-2 h-1.5 rounded-full bg-ink/10" role="img" aria-label={`Reply rate ${rate}%`}><div className="h-full rounded-full bg-success" style={{ width: `${rate}%` }} /></div>
    </button>
  )
}
