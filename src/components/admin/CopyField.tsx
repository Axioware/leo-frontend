import { Copy } from 'lucide-react'
import { useUiStore } from '@/stores/ui.store'

export function CopyField({ value, label, action }: { value: string; label: string; action?: React.ReactNode }) {
  const toast = useUiStore((s) => s.showToast)
  return (
    <div className="flex items-center gap-2"><input readOnly aria-label={label} value={value} className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-paper px-3 font-mono text-[11px]" />
      <button type="button" onClick={() => { void navigator.clipboard?.writeText(value); toast('Copied') }} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs hover:bg-ink/10"><Copy className="size-3.5" aria-hidden />Copy</button>{action}</div>
  )
}
