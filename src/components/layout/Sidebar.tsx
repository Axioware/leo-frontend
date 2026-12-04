import { navGroups } from '@/config/nav.config'
import { SidebarGroup } from '@/components/layout/SidebarGroup'
import { SidebarLogo } from '@/components/layout/SidebarLogo'
import { cn } from '@/lib/utils'

interface SidebarProps {
  collapsed: boolean
  width: number
  isDrawer: boolean
  isMobile: boolean
  drawerOpen: boolean
}

export function Sidebar({ collapsed, width, isDrawer, isMobile, drawerOpen }: SidebarProps) {
  const hidden = isMobile && !drawerOpen
  const floating = isDrawer && drawerOpen
  return (
    <aside
      id="app-sidebar"
      aria-label="Primary"
      inert={hidden}
      style={{ width }}
      className={cn(
        'motion-safe-width fixed inset-y-0 left-0 z-50 flex flex-col text-white/70 transition-[width,transform] duration-200',
        (isMobile || floating) && 'bg-[#0a1226]',
        floating && 'shadow-2xl',
        hidden && '-translate-x-full',
      )}
    >
      <SidebarLogo collapsed={collapsed} />
      <nav aria-label="Main navigation" className="mt-1 flex-1 space-y-3 overflow-y-auto px-2 pb-3">
        {navGroups.map((group, i) => (
          <SidebarGroup key={group.id} group={group} collapsed={collapsed} first={i === 0} />
        ))}
      </nav>
    </aside>
  )
}
