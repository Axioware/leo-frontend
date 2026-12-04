import { useCallback } from 'react'
import { useUiStore } from '@/stores/ui.store'

/** Returns a function that shows a "Simulated: …" toast. */
export function useSimulatedToast() {
  const show = useUiStore((s) => s.showToast)
  return useCallback((what = 'action recorded locally. Nothing was sent.') => show(`Simulated: ${what}`), [show])
}
