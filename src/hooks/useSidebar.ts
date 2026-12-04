import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useUiStore } from '@/stores/ui.store'

export const SIDEBAR_WIDTH = 232
export const SIDEBAR_WIDTH_COLLAPSED = 68

/**
 * Sidebar mode from viewport + saved preference:
 *  - < 640px: overlay drawer, hidden until opened.
 *  - 640–1023px: persistent 68px icon rail; opening it overlays a 232px panel (content does not move).
 *  - >= 1024px: expanded 232px by default and pushes content; the user can collapse it to the rail.
 */
export function useSidebar() {
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const isRailUp = useMediaQuery('(min-width: 640px)')
  const saved = useUiStore((s) => s.sidebarCollapsed)
  const mobileOpen = useUiStore((s) => s.mobileNavOpen)
  const setMobileOpen = useUiStore((s) => s.setMobileNavOpen)
  const toggleSidebar = useUiStore((s) => s.toggleSidebar)

  const isMobile = !isRailUp
  /** True whenever the expanded panel floats over the content (drawer or tablet rail). */
  const isDrawer = !isDesktop
  const collapsed = isDesktop ? (saved ?? false) : isMobile ? false : !mobileOpen
  const width = collapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH
  /** Left margin of the content column. */
  const contentOffset = isMobile ? 0 : isDesktop ? width : SIDEBAR_WIDTH_COLLAPSED

  const toggle = () => (isDrawer ? setMobileOpen(!mobileOpen) : toggleSidebar(collapsed))

  return { isDrawer, isMobile, collapsed, width, contentOffset, mobileOpen, setMobileOpen, toggle }
}
