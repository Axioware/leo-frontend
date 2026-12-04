import { Copy } from 'lucide-react'
import { useUiStore } from '@/stores/ui.store'

export function PhoneNumber({ value, copy = false, className = '' }: { value: string; copy?: boolean; className?: string }) {
  const toast = useUiStore((s) => s.showToast)
  if (!copy) return <span className={`tabular-nums ${className}`}>{value}</span>
  return (
    <button type="button" aria-label={`Copy ${value}`} onClick={() => { void navigator.clipboard?.writeText(value); toast('Copied') }} className={`inline-flex items-center gap-1 tabular-nums hover:text-ink ${className}`}>
      {value}<Copy className="size-3 opacity-60" aria-hidden />
    </button>
  )
}
