import { Play } from 'lucide-react'

export function DialerFooterBar({ valid, onStart }: { valid: boolean; onStart: () => void }) {
  return (
    <div className="sticky bottom-0 z-20 flex items-center justify-between gap-3 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur">
      <p className="text-[11px] text-danger" aria-live="polite">{valid ? '' : 'Pick a board and at least one stage'}</p>
      <button type="button" disabled={!valid} onClick={onStart} className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-strong px-5 text-sm font-semibold text-white disabled:opacity-40"><Play className="size-4" aria-hidden />Start dialing</button>
    </div>
  )
}
