import type { TimeUnit } from '@/types/admin'

export function NumberWithUnit({ label, value, unit, onChange }: { label: string; value: number; unit: TimeUnit; onChange: (v: number, u: TimeUnit) => void }) {
  return (
    <span className="flex gap-1.5">
      <input type="number" min={0} aria-label={`${label} value`} value={value} onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0), unit)} className="h-9 w-20 rounded-lg border border-line bg-paper px-2 text-xs" />
      <select aria-label={`${label} unit`} value={unit} onChange={(e) => onChange(value, e.target.value as TimeUnit)} className="h-9 rounded-lg border border-line bg-paper px-2 text-xs"><option value="minutes">Minutes</option><option value="hours">Hours</option><option value="days">Days</option></select>
    </span>
  )
}
