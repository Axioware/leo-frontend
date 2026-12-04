import { cn } from '@/lib/utils'

interface Props<T extends string> { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string; description?: string; disabled?: boolean }[]; columns?: 1 | 2 | 3 }

export function RadioCardGroup<T extends string>({ label, value, onChange, options, columns = 2 }: Props<T>) {
  return (
    <fieldset className="space-y-1.5"><legend className="text-eyebrow mb-1.5">{label}</legend>
      <div className={cn('grid gap-2', columns === 2 && 'sm:grid-cols-2', columns === 3 && 'sm:grid-cols-3')}>
        {options.map((o) => (
          <label key={o.value} className={cn('flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-xs', value === o.value ? 'border-brand bg-brand/10' : 'border-line hover:bg-ink/5', o.disabled && 'cursor-not-allowed opacity-50')}>
            <input type="radio" name={label} checked={value === o.value} disabled={o.disabled} onChange={() => onChange(o.value)} className="mt-0.5 accent-[var(--brand-strong)]" />
            <span><span className="block font-semibold">{o.label}</span>{o.description && <span className="block text-[11px] text-muted">{o.description}</span>}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
