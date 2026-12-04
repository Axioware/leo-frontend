import { ChevronDown, LogOut, SlidersHorizontal, User } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { mockUser } from '@/mocks/shell'
import { useUiStore } from '@/stores/ui.store'

const itemClass = 'h-[34px] gap-2.5 rounded-md px-3 text-xs focus:bg-ink/5'

export function AccountMenu() {
  const navigate = useNavigate()
  const showToast = useUiStore((s) => s.showToast)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account menu"
        className="flex h-9 shrink-0 items-center gap-2 rounded-md border border-line bg-surface px-2 transition-colors hover:bg-ink/10 focus-visible:outline-1 focus-visible:outline-brand"
      >
        <span className="flex size-6 items-center justify-center rounded-full bg-emerald-500/20 text-[10px] font-bold text-emerald-300">
          {mockUser.initials}
        </span>
        <span className="hidden text-xs font-medium text-ink sm:inline">{mockUser.firstName}</span>
        <ChevronDown className="size-3.5 text-muted" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[222px] rounded-xl border border-line bg-surface p-0 shadow-soft ring-0">
        <div className="px-4 py-3">
          <p className="text-sm font-semibold">{mockUser.name}</p>
          <p className="text-[11px] text-muted">{mockUser.role}</p>
          <p className="text-[11px] text-muted">{mockUser.phone}</p>
        </div>
        <DropdownMenuSeparator className="m-0 bg-line" />
        <div className="p-1">
          <DropdownMenuItem className={itemClass} onClick={() => navigate('/profile')}>
            <User className="size-4 text-muted" aria-hidden /> Profile Settings
          </DropdownMenuItem>
          <DropdownMenuItem className={itemClass} onClick={() => navigate('/settings')}>
            <SlidersHorizontal className="size-4 text-muted" aria-hidden /> System Settings
          </DropdownMenuItem>
          <DropdownMenuItem className={itemClass} onClick={() => showToast('Simulated: signed out locally. No real session exists.')}>
            <LogOut className="size-4 text-muted" aria-hidden /> Sign out
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
