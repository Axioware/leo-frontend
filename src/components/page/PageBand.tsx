import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { brand } from '@/config/brand'
import { StatusDot } from '@/components/ui-shared/StatusDot'

interface PageBandProps {
  title: string
  subtitle?: ReactNode
  showStatus?: boolean
  /** Small org emblem + org name eyebrow (Leaderboard). Defaults to on unless `icon` is given. */
  showOrg?: boolean
  /** Alias for `showOrg` using the spec's name. */
  logo?: boolean
  /** 44px gradient icon tile (My KPIs, Reports, Activity). Replaces the org emblem. */
  icon?: LucideIcon
  /** Small tracked label above the title (e.g. "Templates"). */
  eyebrow?: string
  actions?: ReactNode
  /** One-row band for list/kanban pages: no icon tile or org eyebrow, small title, `tabs` inline. */
  compact?: boolean
  tabs?: ReactNode
  /** Keep `tabs` on their own row (for long tab lists). */
  tabsBelow?: boolean
}

export function PageBand({ title, subtitle, showStatus, showOrg, logo, icon: Icon, eyebrow, actions, compact, tabs, tabsBelow }: PageBandProps) {
  if (compact) {
    return (
      <div className="sticky top-0 z-30 flex min-h-[52px] flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-surface px-4 py-2 sm:px-6">
        <div className="flex min-w-0 max-w-full flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h1 className="text-page-title">{title}</h1>
          {subtitle && <p className="min-w-0 max-w-full truncate text-xs text-muted">{subtitle}</p>}
        </div>
        {tabs && <div className={`order-last min-w-0 basis-full${tabsBelow ? '' : ' lg:order-none lg:flex-1 lg:basis-60'}`}>{tabs}</div>}
        {actions && <div className="ml-auto flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    )
  }
  const org = !Icon && (logo ?? showOrg ?? true)
  return (
    <div className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-4 border-b border-line bg-surface px-4 py-[18px] sm:px-8">
      <div className="flex min-w-0 items-center gap-4">
        {Icon && (
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-brand/30 bg-gradient-to-br from-brand-strong/30 to-brand-strong/5 text-brand">
            <Icon className="size-5" aria-hidden />
          </span>
        )}
        <div className="min-w-0">
          {eyebrow && <p className="text-eyebrow mb-1">{eyebrow}</p>}
          {org && (
            <div className="mb-1.5 flex items-center gap-2">
              <span className="flex size-5 items-center justify-center rounded-md bg-brand-strong/20 text-[9px] font-bold text-brand">{brand.orgInitials}</span>
              <span className="text-eyebrow">{brand.orgName}</span>
            </div>
          )}
          <h1 className="text-page-title truncate">{title}</h1>
          {subtitle && (
            <p className="mt-1.5 flex items-center gap-2 text-xs text-muted">
              {showStatus && <StatusDot />}
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 max-md:w-full">{actions}</div>}
    </div>
  )
}
