import type { ReactNode } from 'react'

export function FormField({ label, error, hint, children, htmlFor }: { label: string; error?: string; hint?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className="text-eyebrow block">{label}</label>
      {children}
      {hint && !error && <p className="text-[10.5px] text-muted-2">{hint}</p>}
      {error && <p role="alert" className="text-[10.5px] text-danger">{error}</p>}
    </div>
  )
}
export const inputCls = 'h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs outline-none focus-visible:border-brand'
