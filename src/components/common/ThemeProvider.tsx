import { useEffect, type ReactNode } from 'react'
import { useUiStore } from '@/stores/ui.store'

/** Syncs the persisted theme to <html> classes (`dark` default, `light` provisional). */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useUiStore((s) => s.theme)

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.classList.toggle('light', theme === 'light')
  }, [theme])

  return children
}
