import { SegmentedControl } from '@/components/ui-shared/SegmentedControl'

export function SegmentedField<T extends string>({ label, value, onChange, options, hint }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; hint?: string }) {
  return (
    <div className="space-y-1.5"><p className="text-eyebrow">{label}</p><SegmentedControl<T> label={label} value={value} onChange={onChange} options={options} />{hint && <p className="text-[11px] text-muted">{hint}</p>}</div>
  )
}
