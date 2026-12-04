import type { RepeatUnit } from '@/types/records'

export interface RepeatValue { on: boolean; every: number; unit: RepeatUnit }

export function RepeatControl({ value, onChange }: { value: RepeatValue; onChange: (v: RepeatValue) => void }) {
  return (
    <span className="flex items-center gap-2 text-xs">
      <label className="flex items-center gap-1.5"><input type="checkbox" checked={value.on} onChange={(e) => onChange({ ...value, on: e.target.checked })} className="accent-[var(--brand-strong)]" />Repeat</label>
      {value.on && <span className="flex items-center gap-1.5 text-muted">every
        <input type="number" min={1} aria-label="Repeat every" value={value.every} onChange={(e) => onChange({ ...value, every: Math.max(1, Number(e.target.value) || 1) })} className="h-7 w-14 rounded-md border border-line bg-paper px-1.5 text-ink" />
        <select aria-label="Repeat unit" value={value.unit} onChange={(e) => onChange({ ...value, unit: e.target.value as RepeatUnit })} className="h-7 rounded-md border border-line bg-paper px-1 text-ink"><option value="day">day</option><option value="week">week</option><option value="month">month</option></select></span>}
    </span>
  )
}
