import { useState } from 'react'
import { formatDistanceToNowStrict, subMinutes } from 'date-fns'
import { Bell, Megaphone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { HeaderIconButton } from '@/components/layout/HeaderIconButton'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { mockNotifications } from '@/mocks/shell'
import { useUiStore } from '@/stores/ui.store'

export function NotificationsMenu() {
  const unreadIds = useUiStore((s) => s.unreadIds)
  const markAllRead = useUiStore((s) => s.markAllRead)
  const [open, setOpen] = useState(false)
  // Notifications are local mock data, so there is nothing to wait for.
  const handleOpenChange = (next: boolean) => setOpen(next)

  const count = unreadIds.length

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <HeaderIconButton label={count ? `Notifications, ${count} unread` : 'Notifications'} icon={Bell}>
            {count > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex size-[17px] items-center justify-center rounded-full bg-danger text-[9px] font-bold text-white">
                {count}
              </span>
            )}
          </HeaderIconButton>
        }
      />
      <PopoverContent align="end" className="w-[360px] gap-0 border border-line bg-surface p-0">
        <div className="flex items-center justify-between px-4 pt-3 pb-1">
          <h2 className="text-sm font-semibold">Notifications</h2>
          <Link to="/settings/notifications" onClick={() => setOpen(false)} className="flex items-center gap-1 text-xs text-brand hover:underline">
            <Megaphone className="size-3.5" aria-hidden /> View all
          </Link>
        </div>
        <div className="px-4 pb-2">
          <button type="button" onClick={markAllRead} disabled={count === 0} className="text-[11px] text-brand hover:underline disabled:text-muted-2 disabled:no-underline">
            Mark all read
          </button>
        </div>
        <ul className="max-h-[360px] divide-y divide-line overflow-y-auto border-t border-line">
          {mockNotifications.length === 0 && (
            <li className="px-4 py-8 text-center text-xs text-muted">You're all caught up.</li>
          )}
          {            mockNotifications.map(({ id, title, description, minutesAgo, icon: Icon }) => (
              <li key={id} className="flex items-start gap-3 px-4 py-3 hover:bg-ink/5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink/10 text-muted">
                  <Icon className="size-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">{title}</p>
                  <p className="truncate text-[11px] text-muted">{description}</p>
                  <p className="mt-0.5 text-[10px] text-muted-2">
                    {formatDistanceToNowStrict(subMinutes(new Date(), minutesAgo), { addSuffix: true })}
                  </p>
                </div>
                {unreadIds.includes(id) && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand" aria-label="Unread" />}
              </li>
            ))}
        </ul>
      </PopoverContent>
    </Popover>
  )
}
