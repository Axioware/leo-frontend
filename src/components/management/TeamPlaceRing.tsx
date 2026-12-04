import { InfoPopover } from '@/components/management/InfoPopover'

/** Ring fill = inverse percentile among reps. Top 25% green, 26–70% amber, below red. */
export function TeamPlaceRing({ percentile, rank, of }: { percentile: number; rank: number; of: number }) {
  const fill = 1 - (percentile - 1 / of)
  const color = percentile <= 0.25 ? '#22c55e' : percentile <= 0.7 ? '#f59e0b' : '#dc2626'
  const r = 22
  const c = 2 * Math.PI * r
  return (
    <div className="flex items-center gap-3">
      <svg width="56" height="56" viewBox="0 0 56 56" role="img" aria-label={`Team place ${rank} of ${of}`}>
        <circle cx="28" cy="28" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="5" />
        <circle cx="28" cy="28" r={r} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${c * fill} ${c}`} transform="rotate(-90 28 28)" />
        <text x="28" y="32" textAnchor="middle" fontSize="12" fontWeight="700" fill={color}>#{rank}</text>
      </svg>
      <div>
        <p className="text-eyebrow flex items-center gap-1.5">Team place <InfoPopover text="Where this rep sits among acquisitions reps by contracts in the range. The ring fills the inverse of the percentile." label="About team place" /></p>
        <p className="text-xs text-muted">{rank} of {of} reps</p>
      </div>
    </div>
  )
}
