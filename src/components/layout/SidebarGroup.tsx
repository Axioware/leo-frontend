import type { NavGroup } from '@/config/nav.config'
import { SidebarItem } from '@/components/layout/SidebarItem'

export function SidebarGroup({ group, collapsed, first }: { group: NavGroup; collapsed: boolean; first: boolean }) {
  return (
    <div role="group" aria-label={group.label}>
      {collapsed ? (
        !first && <div className="mx-3 mb-3 h-px bg-white/10" aria-hidden />
      ) : (
        <div className="text-nav-heading px-3 pb-1">{group.label}</div>
      )}
      <div className="space-y-0.5">
        {group.items.map((item) => (
          <SidebarItem key={item.id} item={item} collapsed={collapsed} />
        ))}
      </div>
    </div>
  )
}
