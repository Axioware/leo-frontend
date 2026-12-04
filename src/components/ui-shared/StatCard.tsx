import type { ReactNode } from 'react'
import { Info } from 'lucide-react'
import { Card } from '@/components/ui-shared/Card'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

interface StatCardProps {
  label: string
  value: string | number
  target?: string | number
  info?: string
  footnote?: ReactNode
  glow?: 'gold'
}

export function StatCard({ label, value, target, info, footnote, glow }: StatCardProps) {
  return (
    <Card glow={glow}>
      <div className="flex items-center gap-1.5">
        <span className="text-eyebrow">{label}</span>
        {info && (
          <Tooltip>
            <TooltipTrigger render={<button type="button" aria-label={`About ${label}`} className="text-muted-2 hover:text-ink" />}>
              <Info className="size-3" aria-hidden />
            </TooltipTrigger>
            <TooltipContent>{info}</TooltipContent>
          </Tooltip>
        )}
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <span className="font-numerals">{value}</span>
        {target !== undefined && <span className="text-sm text-muted">/ {target}</span>}
      </div>
      {footnote && <div className="mt-2 text-[11px] text-muted">{footnote}</div>}
    </Card>
  )
}
