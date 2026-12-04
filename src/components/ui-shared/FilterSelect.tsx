import type { ComponentProps } from 'react'
import { ChevronDown, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface FilterSelectProps extends ComponentProps<'select'> {
  icon?: LucideIcon
  label: string
}

/** Native select styled for header filters (keeps full keyboard/a11y behavior). */
export function FilterSelect({ icon: Icon, label, className, children, ...props }: FilterSelectProps) {
  return (
    <div className="relative">
      {Icon && <Icon className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" aria-hidden />}
      <select
        aria-label={label}
        className={cn(
          'h-9 appearance-none rounded-lg border border-line bg-surface pr-8 text-xs text-ink focus-visible:outline-1 focus-visible:outline-brand',
          Icon ? 'pl-9' : 'pl-3',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-muted" aria-hidden />
    </div>
  )
}
