import { Lock } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useUiStore } from '@/stores/ui.store'

export function ModeToggle() {
  const toast = useUiStore((s) => s.showToast)
  return (
    <div role="radiogroup" aria-label="Mode" className="inline-flex rounded-lg border border-line p-0.5 text-xs">
      <button type="button" role="radio" aria-checked onClick={() => toast('Standard mode is already on.')} className="rounded-md bg-brand-strong/30 px-3 py-1 text-brand-soft">Standard mode</button>
      <Tooltip><TooltipTrigger render={<button type="button" role="radio" aria-checked={false} onClick={() => toast('Empire mode is not available in this demo.')} className="inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-muted" />}><Lock className="size-3 text-gold" aria-hidden />Empire mode</TooltipTrigger><TooltipContent>Empire mode is not available in this demo</TooltipContent></Tooltip>
    </div>
  )
}
