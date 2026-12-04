import { NavLink, useLocation, useMatch } from 'react-router-dom'
import { allNavItems } from '@/config/nav.config'
import type { NavItem } from '@/config/nav.config'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

const ACTIVE_BG = 'linear-gradient(100deg, rgba(96,165,250,0.16), rgba(255,255,255,0.05) 70%)'
const ACTIVE_SHADOW = 'inset 0 1px 0 rgba(255,255,255,0.07), 0 0 22px -6px rgba(59,130,246,0.35)'

export function SidebarItem({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const { pathname } = useLocation()
  const exact = useMatch({ path: item.to, end: true }) !== null
  const owned = allNavItems.some((o) => o.to !== item.to && (pathname === o.to || pathname.startsWith(`${o.to}/`)) && o.to.startsWith(item.to))
  const active = exact || (!!item.matchPrefix && pathname.startsWith(`${item.to}/`) && !owned)
  const Icon = item.icon

  const link = (
    <NavLink
      to={item.to}
      end
      aria-label={collapsed ? item.label : undefined}
      style={active ? { background: ACTIVE_BG, boxShadow: ACTIVE_SHADOW } : undefined}
      className={cn(
        'text-nav relative flex h-[34px] items-center rounded-lg border border-transparent py-2 transition-colors',
        'focus-visible:outline-1 focus-visible:outline-brand',
        collapsed ? 'justify-center px-0' : 'gap-3 px-3',
        active ? 'text-white' : 'text-white/70 hover:bg-white/5 hover:text-white',
        item.highlight && !active && 'border-white/25 shadow-[0_0_14px_-4px_rgba(96,165,250,0.5)]',
      )}
    >
      {active && (
        <span aria-hidden className="absolute top-1/2 -left-2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-brand" />
      )}
      <span className="relative flex shrink-0">
        <Icon className={cn('size-[17px]', active && 'text-brand')} aria-hidden />
        {collapsed && (item.badge || item.highlight) && (
          <span aria-hidden className="absolute -top-1 -right-1.5 size-2 rounded-full bg-brand" />
        )}
      </span>
      {!collapsed && <span className="truncate">{item.label}</span>}
      {!collapsed && item.badge ? (
        <span className="ml-auto inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#2563eb] px-1 text-[10px] font-bold text-white">
          {item.badge}
        </span>
      ) : null}
    </NavLink>
  )

  if (!collapsed) return link
  return (
    <Tooltip>
      <TooltipTrigger render={link} />
      <TooltipContent side="right">{item.label}</TooltipContent>
    </Tooltip>
  )
}
