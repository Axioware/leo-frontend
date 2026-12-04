import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { InfoPopover } from '@/components/management/InfoPopover'

export function FormRow({ label, info, children }: { label: string; info?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 border-b border-line py-3 last:border-0 sm:flex-row sm:items-start sm:gap-4">
      <div className="flex w-[170px] shrink-0 items-center gap-1.5 text-xs text-muted">{label}{info && <InfoPopover text={info} label={`About ${label}`} />}</div>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

export const selectCls = 'h-9 w-full rounded-lg border border-line bg-paper px-2.5 text-xs focus-visible:outline-1 focus-visible:outline-brand'

export function CardShell({ icon: Icon, title, subtitle, children }: { icon: LucideIcon; title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-surface">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <span className="flex size-7 items-center justify-center rounded-lg bg-brand/15 text-brand"><Icon className="size-4" aria-hidden /></span>
        <div><h2 className="text-sm font-semibold">{title}</h2>{subtitle && <p className="text-[11px] text-muted">{subtitle}</p>}</div>
      </header>
      <div className="px-4 py-1">{children}</div>
    </section>
  )
}
