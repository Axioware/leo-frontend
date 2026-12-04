import { cn } from '@/lib/utils'

const tone: Record<string, string> = { Active: 'bg-success/15 text-success', On: 'bg-success/15 text-success', Done: 'bg-success/15 text-success', Live: 'bg-success/15 text-success', Draft: 'bg-ink/10 text-muted', Off: 'bg-ink/10 text-muted', Paused: 'bg-amber-500/15 text-amber-300', 'In progress': 'bg-brand/15 text-brand', Beta: 'bg-violet-500/20 text-violet-300' }

export function StatusPill({ status, className }: { status: string; className?: string }) {
  return <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold', tone[status] ?? tone.Draft, className)}>{status}</span>
}
