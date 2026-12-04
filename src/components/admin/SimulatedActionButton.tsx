import type { ReactNode } from 'react'
import { useUiStore } from '@/stores/ui.store'
import { cn } from '@/lib/utils'

interface Props { children: ReactNode; message: string; onDone?: () => void; className?: string; primary?: boolean; disabled?: boolean }

/** A button whose action is local only; it always toasts "Simulated: …". */
export function SimulatedActionButton({ children, message, onDone, className, primary, disabled }: Props) {
  const toast = useUiStore((s) => s.showToast)
  return <button type="button" disabled={disabled} onClick={() => { onDone?.(); toast(`Simulated: ${message}`) }} className={cn('inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium disabled:opacity-50', primary ? 'bg-brand-strong text-white' : 'border border-line hover:bg-ink/10', className)}>{children}</button>
}
