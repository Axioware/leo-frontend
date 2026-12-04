export const formatCurrency = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`
export const formatCompact = (n: number) => new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
export const formatNumber = (n: number) => n.toLocaleString('en-US')
export const formatPercent = (n: number, digits = 0) => `${(n * 100).toFixed(digits)}%`

/** Lead -> contract ratio shown as "1:N" (lower is better). */
export const formatRatio = (leads: number, contracts: number) => (contracts > 0 && leads >= contracts ? `1:${Math.round(leads / contracts)}` : '—')

export function formatDuration(totalSeconds: number) {
  const s = Math.round(totalSeconds)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m ${sec}s`
  return `${sec}s`
}

export const pluralize = (n: number, word: string, plural = `${word}s`) => `${formatNumber(n)} ${n === 1 ? word : plural}`

export const formatMoney = (n: number | null | undefined) => (n == null ? '—' : formatCurrency(n))

/** "21h", "13d", "5m" style age. */
export function formatAge(ms: number): string {
  const m = Math.max(0, Math.round(ms / 60_000))
  if (m < 60) return `${m}m`
  const h = Math.round(m / 60)
  if (h < 48) return `${h}h`
  return `${Math.round(h / 24)}d`
}
