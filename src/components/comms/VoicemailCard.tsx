import { useState } from 'react'
import { Pause, Play, Voicemail } from 'lucide-react'
import { Waveform } from '@/components/comms/Waveform'
import { useSimulatedToast } from '@/components/comms/useSimulatedToast'
import { formatDuration } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { TimelineEvent } from '@/types/comms'

export function VoicemailCard({ event, faded }: { event: Extract<TimelineEvent, { kind: 'voicemail' }>; faded?: boolean }) {
  const [playing, setPlaying] = useState(false)
  const simulated = useSimulatedToast()
  return (
    <div className={cn('mx-auto my-2 max-w-sm rounded-xl border border-line bg-surface p-3 text-xs transition-opacity', faded && 'opacity-45')}>
      <div className="flex items-center gap-2"><Voicemail className="size-3.5 text-brand" aria-hidden /><span className="font-medium">Voicemail · {formatDuration(event.durationSec)}</span></div>
      <div className="mt-2 flex items-center gap-2">
        <button type="button" aria-label={playing ? 'Pause voicemail' : 'Play voicemail'} onClick={() => { setPlaying((p) => !p); if (!playing) simulated('no audio plays. This is a visual stub.') }} className="flex size-7 items-center justify-center rounded-full bg-brand-strong text-white">{playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}</button>
        <Waveform playing={playing} className="flex-1" />
      </div>
      <p className="mt-2 text-[11px] text-muted">“{event.transcript}”</p>
    </div>
  )
}
