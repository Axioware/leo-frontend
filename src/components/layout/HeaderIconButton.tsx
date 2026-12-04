import type { ComponentProps } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

interface HeaderIconButtonProps extends ComponentProps<'button'> {
  label: string
  icon: LucideIcon
}

/** 36x36 icon button with tooltip. Spreads extra props so it can be used as a menu/popover trigger. */
export function HeaderIconButton({ label, icon: Icon, className, children, ...props }: HeaderIconButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={label}
            className={cn(
              'relative inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-[#a7a7af] transition-colors',
              'hover:bg-ink/10 hover:text-white focus-visible:outline-1 focus-visible:outline-brand',
              className,
            )}
            {...props}
          >
            <Icon className="size-4" aria-hidden />
            {children}
          </button>
        }
      />
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  )
}
