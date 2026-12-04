import { useEffect, useState } from 'react'
import { PhoneIncoming } from 'lucide-react'
import { PersonAvatar } from '@/components/management/PersonAvatar'
import { useUiStore } from '@/stores/ui.store'

interface LiveCallCardProps {
  repId: string
  repName: string
  leadName: string
  direction: 'Inbound' | 'Outbound'
}

/** INERT in the demo: the monitoring buttons only show a toast. */
export function LiveCallCard({ repId, repName, leadName, direction }: LiveCallCardProps) {
  const [seconds, setSeconds] = useState(42)
  const toast = useUiStore((s) => s.showToast)
  useEffect(() => {
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(id)
  }, [])
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0')
  const ss = String(seconds % 60).padStart(2, '0')
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-line bg-paper/40 p-4">
      <PersonAvatar id={repId} size={36} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{repName} <span className="text-muted">with</span> {leadName}</p>
        <p className="flex items-center gap-1.5 text-[11px] text-muted"><PhoneIncoming className="size-3" aria-hidden /> {direction} · <span className="tabular-nums text-success">{mm}:{ss}</span></p>
      </div>
      {(['Listen', 'Whisper', 'Barge'] as const).map((a) => (
        <button key={a} type="button" onClick={() => toast('Live call monitoring is disabled in the demo')} className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs hover:bg-ink/10">
          {a}
        </button>
      ))}
    </div>
  )
}
