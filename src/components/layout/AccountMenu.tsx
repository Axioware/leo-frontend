import { ArrowLeftRight, ChevronDown, LogOut, SlidersHorizontal, User } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { env } from '@/lib/env'
import { mockUser } from '@/mocks/shell'
import { useAuthStore } from '@/stores/auth.store'
import { useUiStore } from '@/stores/ui.store'

const itemClass = 'h-[34px] gap-2.5 rounded-md px-3 text-xs focus:bg-ink/5'

const ACCESS_LABEL: Record<string, string> = { admin: 'Admin', user: 'User', read_only: 'Read Only' }

function initialsOf(first: string, last: string, email: string) {
  const letters = `${first.trim().charAt(0)}${last.trim().charAt(0)}`.toUpperCase()
  return letters || email.charAt(0).toUpperCase() || '?'
}

export function AccountMenu() {
  const navigate = useNavigate()
  const showToast = useUiStore((s) => s.showToast)
  const user = useAuthStore((s) => s.user)
  const context = useAuthStore((s) => s.context)
  const workspaceCount = useAuthStore((s) => s.workspaces.length)
  const { logout, switchWorkspace } = useAuthStore.getState()
  // Demo mode (no backend): the mock user, exactly as before.
  const live = env.authEnabled && user !== null
  const shown = live
    ? {
        name: user.full_name || user.email,
        firstName: user.first_name || user.email,
        initials: initialsOf(user.first_name, user.last_name, user.email),
        role: [context ? (ACCESS_LABEL[context.membership.access_level] ?? context.membership.access_level) : null, context?.company.name].filter(Boolean).join(' · '),
        phone: user.phone,
      }
    : mockUser

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account menu"
        className="flex h-9 shrink-0 items-center gap-2 rounded-md border border-line bg-surface px-2 transition-colors hover:bg-ink/10 focus-visible:outline-1 focus-visible:outline-brand"
      >
        <span className="flex size-6 items-center justify-center rounded-full bg-emerald-500/20 text-[10px] font-bold text-emerald-300">
          {shown.initials}
        </span>
        <span className="hidden text-xs font-medium text-ink sm:inline">{shown.firstName}</span>
        <ChevronDown className="size-3.5 text-muted" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[222px] rounded-xl border border-line bg-surface p-0 shadow-soft ring-0">
        <div className="px-4 py-3">
          <p className="text-sm font-semibold">{shown.name}</p>
          <p className="text-[11px] text-muted">{shown.role}</p>
          {shown.phone && <p className="text-[11px] text-muted">{shown.phone}</p>}
        </div>
        <DropdownMenuSeparator className="m-0 bg-line" />
        <div className="p-1">
          <DropdownMenuItem className={itemClass} onClick={() => navigate('/profile')}>
            <User className="size-4 text-muted" aria-hidden /> Profile Settings
          </DropdownMenuItem>
          <DropdownMenuItem className={itemClass} onClick={() => navigate('/settings')}>
            <SlidersHorizontal className="size-4 text-muted" aria-hidden /> System Settings
          </DropdownMenuItem>
          {live && workspaceCount > 1 && (
            <DropdownMenuItem className={itemClass} onClick={() => { switchWorkspace(); navigate('/workspaces') }}>
              <ArrowLeftRight className="size-4 text-muted" aria-hidden /> Switch workspace
            </DropdownMenuItem>
          )}
          <DropdownMenuItem className={itemClass} onClick={() => (live ? void logout() : showToast('Simulated: signed out locally. No real session exists.'))}>
            <LogOut className="size-4 text-muted" aria-hidden /> Sign out
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
