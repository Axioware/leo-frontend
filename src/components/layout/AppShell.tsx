import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { CommandPalette } from '@/components/layout/CommandPalette'
import { Header } from '@/components/layout/Header'
import { Sidebar } from '@/components/layout/Sidebar'
import { CallInterface } from '@/components/comms/CallInterface'
import { Softphone } from '@/components/comms/Softphone'
import { Toast } from '@/components/layout/Toast'
import { useSidebar } from '@/hooks/useSidebar'
import { useUiStore } from '@/stores/ui.store'

export function AppShell() {
  const { isDrawer, isMobile, collapsed, width, contentOffset, mobileOpen, setMobileOpen, toggle } = useSidebar()
  const { pathname } = useLocation()
  const setPaletteOpen = useUiStore((s) => s.setPaletteOpen)

  // Close the drawer on route change.
  useEffect(() => setMobileOpen(false), [pathname, setMobileOpen])

  // Global shortcuts: Ctrl/⌘+K opens the palette; Esc closes the drawer.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen(true)
      } else if (e.key === 'Escape') {
        setMobileOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setPaletteOpen, setMobileOpen])

  return (
    <div className="h-screen overflow-hidden" style={{ background: 'var(--shell-bg)' }}>
      {isDrawer && mobileOpen && (
        <div aria-hidden className="fixed inset-0 z-40 bg-black/50" onClick={() => setMobileOpen(false)} />
      )}
      <Sidebar collapsed={collapsed} width={width} isDrawer={isDrawer} isMobile={isMobile} drawerOpen={mobileOpen} />
      <div
        className="motion-safe-width flex h-full min-w-0 flex-col transition-[margin] duration-200"
        style={{ marginLeft: contentOffset }}
      >
        <Header collapsed={collapsed} isDrawer={isDrawer} drawerOpen={mobileOpen} onToggleSidebar={toggle} />
        <main
          id="content"
          className="scroll-panel min-h-0 flex-1 overflow-auto rounded-tl-2xl border-t border-l border-line bg-paper text-ink"
          style={{
            paddingBottom: 'var(--dialer-floater-h, 0px)',
            backgroundImage: 'radial-gradient(1300px 620px at 50% -22%, rgba(59,130,246,0.07), transparent 60%)',
          }}
        >
          <Outlet />
        </main>
      </div>
      <CommandPalette />
      <Softphone />
      <CallInterface />
      <Toast />
    </div>
  )
}
