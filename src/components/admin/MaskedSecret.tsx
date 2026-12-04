import { Copy, Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useUiStore } from '@/stores/ui.store'

/** Masked by default; reveal is an explicit button. The value is always a fake demo string. */
export function MaskedSecret({ value, label, showLabel = 'Show' }: { value: string; label: string; showLabel?: string }) {
  const [shown, setShown] = useState(false)
  const toast = useUiStore((s) => s.showToast)
  return (
    <div className="flex items-center gap-2">
      <code aria-label={label} className="min-w-0 flex-1 truncate rounded-lg border border-line bg-paper px-3 py-2 font-mono text-[11px]">{shown ? value : `${value.slice(0, 12)}${'•'.repeat(12)}`}</code>
      <button type="button" aria-label={`${shown ? 'Hide' : showLabel} ${label}`} onClick={() => setShown((s) => !s)} className="rounded-lg border border-line p-2 hover:bg-ink/10">{shown ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}</button>
      <button type="button" aria-label={`Copy ${label}`} onClick={() => { void navigator.clipboard?.writeText(value); toast('Copied (demo value)') }} className="rounded-lg border border-line p-2 hover:bg-ink/10"><Copy className="size-3.5" /></button>
    </div>
  )
}
