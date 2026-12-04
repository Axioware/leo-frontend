import type { LucideIcon } from 'lucide-react'
import { HeaderIconButton } from '@/components/layout/HeaderIconButton'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

interface PlaceholderPopoverProps {
  label: string
  icon: LucideIcon
  message: string
}

export function PlaceholderPopover({ label, icon, message }: PlaceholderPopoverProps) {
  return (
    <Popover>
      <PopoverTrigger render={<HeaderIconButton label={label} icon={icon} />} />
      <PopoverContent align="end" className="w-64 border border-line bg-surface p-4 text-xs text-muted">
        {message}
      </PopoverContent>
    </Popover>
  )
}
