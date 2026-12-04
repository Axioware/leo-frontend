const chips: [string, number][] = [['+3h', 3 * 3_600_000], ['+1d', 86_400_000], ['+3d', 3 * 86_400_000], ['+7d', 7 * 86_400_000]]

export function SnoozeChips({ onSnooze, label }: { onSnooze: (ms: number, text: string) => void; label: string }) {
  return (
    <span className="flex gap-1" role="group" aria-label={`Snooze ${label}`}>
      {chips.map(([t, ms]) => <button key={t} type="button" onClick={(e) => { e.stopPropagation(); onSnooze(ms, t) }} className="rounded-full border border-line px-1.5 py-0.5 text-[10px] text-muted hover:bg-ink/10 hover:text-ink">{t}</button>)}
    </span>
  )
}
