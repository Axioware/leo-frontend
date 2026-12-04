import { FlaskConical } from 'lucide-react'

/** Persistent "Demo mode" chip shown wherever actions are simulated. */
export function SimulatedBadge({ className = '' }: { className?: string }) {
  return (
    <span title="Nothing is sent or dialed. All actions are simulated locally." className={`inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300 ${className}`}>
      <FlaskConical className="size-3" aria-hidden />Demo mode
    </span>
  )
}
