import { Moon, ChevronLeft, ChevronRight, Presentation, Sun } from 'lucide-react'
import { AccountMenu } from '@/components/layout/AccountMenu'
import { GlobalSearchButton } from '@/components/layout/GlobalSearchButton'
import { HeaderIconButton } from '@/components/layout/HeaderIconButton'
import { NotificationsMenu } from '@/components/layout/NotificationsMenu'
import { CalendarPopover } from '@/components/layout/CalendarPopover'
import { SoftphoneTrigger } from '@/components/comms/SoftphoneTrigger'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/stores/ui.store'

interface HeaderProps {
  collapsed: boolean
  isDrawer: boolean
  drawerOpen: boolean
  onToggleSidebar: () => void
}

export function Header({ collapsed, isDrawer, drawerOpen, onToggleSidebar }: HeaderProps) {
  const theme = useUiStore((s) => s.theme)
  const toggleTheme = useUiStore((s) => s.toggleTheme)
  const presentation = useUiStore((s) => s.presentationMode)
  const togglePresentation = useUiStore((s) => s.togglePresentationMode)

  const expanded = isDrawer ? drawerOpen : !collapsed
  const ToggleIcon = expanded ? ChevronLeft : ChevronRight

  return (
    <header className="z-40 flex h-[52px] shrink-0 items-center gap-3 px-4">
      <HeaderIconButton
        label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
        icon={ToggleIcon}
        onClick={onToggleSidebar}
        aria-expanded={expanded}
        aria-controls="app-sidebar"
      />
      <GlobalSearchButton />
      <div className="flex-1" />
      <HeaderIconButton
        label="Turn on presentation mode"
        icon={Presentation}
        aria-pressed={presentation}
        onClick={togglePresentation}
        className={cn('hidden md:inline-flex', presentation && 'border-brand text-brand')}
      />
      <HeaderIconButton
        label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        icon={theme === 'dark' ? Sun : Moon}
        onClick={toggleTheme}
      />
      <SoftphoneTrigger />
      <CalendarPopover />
      <NotificationsMenu />
      <AccountMenu />
    </header>
  )
}
