import { Bell, Clock } from 'lucide-react'
import { formatAge } from '@/lib/format'
import { DEMO_NOW } from '@/mocks/now'
import { cn } from '@/lib/utils'
import type { AlertRecord } from '@/types/records'

interface Props { alert: AlertRecord; muted: boolean; onRead: () => void; onClear: () => void; onMute: () => void }

export function AlertItem({ alert: a, muted, onRead, onClear, onMute }: Props) {
  const unread = !a.read && !muted
  const Icon = a.kind === 'task' ? Clock : Bell
  const link = 'text-brand hover:underline'
  return (
    <li className={cn('flex items-start gap-3 border-b border-line px-3 py-3', unread && 'border-l-2 border-l-brand bg-brand/5', muted && 'opacity-50')}>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-ink/10 text-muted"><Icon className="size-4" aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-[13px] font-semibold"><span className="truncate">{a.title}</span><span className="ml-auto shrink-0 text-[11px] font-normal text-muted">{formatAge(DEMO_NOW.getTime() + 3_600_000 - a.at)}</span></p>
        <p className="text-[11px] text-muted">{a.subtitle}</p>
        <p className="mt-1 flex flex-wrap gap-x-3 text-[11px]">
          {!a.read && <button type="button" onClick={onRead} className={link}>Mark read</button>}
          <button type="button" onClick={onClear} className={link}>Clear</button>
          <button type="button" onClick={onMute} className={link}>{muted ? 'Enable these notifications' : 'Disable these notifications'}</button>
        </p>
      </div>
    </li>
  )
}
