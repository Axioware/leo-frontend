import { AlertTriangle, Check } from 'lucide-react'
import { format } from 'date-fns'
import type { DeliveryStatus } from '@/types/comms'

interface DeliveryMetaProps { to: string; at: number; status: DeliveryStatus; auto: boolean; scheduled?: boolean; onRetry?: () => void }

export function DeliveryMeta({ to, at, status, auto, scheduled, onRetry }: DeliveryMetaProps) {
  return (
    <p className="mt-1 flex flex-wrap items-center justify-end gap-1 text-[10px] text-muted">
      <span>to {to} · {format(at, 'MMM d, h:mm a')}</span>
      {scheduled && <span className="rounded bg-violet-500/20 px-1 text-violet-300">Scheduled</span>}
      {status === 'sending' && <span>· Sending…</span>}
      {status === 'delivered' && <span className="inline-flex items-center gap-0.5">· Delivered <Check className="size-3 text-success" aria-hidden /></span>}
      {status === 'failed' && <span className="inline-flex items-center gap-1 text-danger">· Failed <AlertTriangle className="size-3" aria-hidden />{onRetry && <button type="button" onClick={onRetry} className="underline">Retry</button>}</span>}
      {auto && <span>· auto</span>}
    </p>
  )
}
