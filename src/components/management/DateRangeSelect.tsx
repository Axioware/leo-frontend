import { useState } from 'react'
import { Calendar as CalendarIcon } from 'lucide-react'
import { DayPicker, type DateRange as PickerRange } from 'react-day-picker'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { activityPresets, formatRangeLabel, resolveRangeValue, standardPresets, type RangePreset, type RangeValue } from '@/lib/date-ranges'
import { DEMO_NOW } from '@/mocks/now'

interface DateRangeSelectProps {
  value: RangeValue
  onChange: (value: RangeValue) => void
  variant?: 'standard' | 'activity'
  label?: string
  /** What relative presets resolve against. Demo screens use the demo clock (the default). */
  now?: Date
}

export function DateRangeSelect({ value, onChange, variant = 'standard', label = 'Date range', now = DEMO_NOW }: DateRangeSelectProps) {
  const [open, setOpen] = useState(false)
  const presets = variant === 'activity' ? activityPresets : standardPresets
  const resolved = resolveRangeValue(value, now)
  const [draft, setDraft] = useState<PickerRange | undefined>({ from: resolved.start, to: resolved.end })

  const onSelect = (preset: RangePreset) => {
    if (preset === 'custom') {
      onChange({ preset, from: resolved.start.getTime(), to: resolved.end.getTime() })
      setOpen(true)
    } else onChange({ preset })
  }

  return (
    <div className="flex items-center gap-2">
      <div className="relative">
        <CalendarIcon className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" aria-hidden />
        <select
          aria-label={label}
          value={value.preset}
          onChange={(e) => onSelect(e.target.value as RangePreset)}
          className="h-9 appearance-none rounded-lg border border-line bg-surface pr-8 pl-9 text-xs text-ink focus-visible:outline-1 focus-visible:outline-brand"
        >
          {presets.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
      </div>
      {value.preset === 'custom' && (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger className="h-9 rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10" aria-label="Edit custom range">
            {formatRangeLabel(resolved)}
          </PopoverTrigger>
          <PopoverContent align="end" className="w-auto border border-line bg-surface p-3">
            <DayPicker
              mode="range" numberOfMonths={2} defaultMonth={resolved.start} selected={draft} onSelect={setDraft}
              endMonth={new Date(now.getFullYear() + 1, 11)}
              onDayClick={() => undefined}
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="rounded-lg px-3 py-1.5 text-xs text-muted hover:text-ink" onClick={() => setOpen(false)}>Cancel</button>
              <button
                type="button" disabled={!draft?.from}
                className="rounded-lg bg-brand-strong px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                onClick={() => {
                  if (draft?.from) onChange({ preset: 'custom', from: draft.from.getTime(), to: (draft.to ?? draft.from).getTime() })
                  setOpen(false)
                }}
              >
                Apply
              </button>
            </div>
          </PopoverContent>
        </Popover>
      )}
    </div>
  )
}
