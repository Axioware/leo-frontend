import { Check } from 'lucide-react'
import { useUiStore } from '@/stores/ui.store'

interface Props { dirty: boolean; onSave: () => void; label?: string; disabled?: boolean; sticky?: boolean }

/** "All changes saved." vs a Save button. Saving is local and simulated. */
export function SaveBar({ dirty, onSave, label = 'Save changes', disabled, sticky }: Props) {
  const toast = useUiStore((s) => s.showToast)
  return (
    <div className={`flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-2.5 text-xs ${sticky ? 'sticky bottom-3 z-20 shadow-lg' : ''}`}>
      <span className={dirty ? 'text-amber-300' : 'flex items-center gap-1.5 text-success'} aria-live="polite">{dirty ? 'You have unsaved changes.' : <><Check className="size-3.5" aria-hidden />All changes saved.</>}</span>
      <button type="button" disabled={!dirty || disabled} onClick={() => { onSave(); toast('Simulated: saved locally. Nothing was changed outside this browser.') }} className="h-8 rounded-lg bg-brand-strong px-4 font-medium text-white disabled:opacity-40">{label}</button>
    </div>
  )
}
