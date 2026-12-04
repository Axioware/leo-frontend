import { Info } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

export function InfoPopover({ text, label = 'More info' }: { text: string; label?: string }) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={label}
        className="inline-flex size-4 items-center justify-center rounded-full text-muted-2 transition-colors hover:text-ink focus-visible:outline-1 focus-visible:outline-brand"
      >
        <Info className="size-3" aria-hidden />
      </PopoverTrigger>
      <PopoverContent className="w-64 border border-line bg-surface p-3 text-[11px] leading-relaxed font-normal normal-case tracking-normal text-muted">
        {text}
      </PopoverContent>
    </Popover>
  )
}
