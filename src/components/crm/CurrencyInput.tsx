import { cn } from '@/lib/utils'

export const parseCurrency = (s: string): number | null => { const d = s.replace(/[^\d]/g, ''); return d ? Number(d) : null }
export const maskCurrency = (n: number | null | undefined) => (n == null ? '' : n.toLocaleString('en-US'))

export function CurrencyInput({ value, onChange, label, className, placeholder = '$0' }: { value: number | null; onChange: (v: number | null) => void; label: string; className?: string; placeholder?: string }) {
  return (
    <input
      aria-label={label} inputMode="numeric" placeholder={placeholder} value={value == null ? '' : `$${maskCurrency(value)}`}
      onChange={(e) => onChange(parseCurrency(e.target.value))}
      className={cn('h-8 w-full rounded-md border border-line bg-paper px-2 text-right text-xs tabular-nums outline-none focus-visible:border-brand', className)}
    />
  )
}
