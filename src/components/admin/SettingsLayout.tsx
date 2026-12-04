import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { SimulatedBadge } from '@/components/comms/SimulatedBadge'
import { SubNav, type SubNavItem } from '@/components/admin/SubNav'
import { TabStrip, type TabDef } from '@/components/admin/TabStrip'
import { PageBand } from '@/components/page/PageBand'
import { PageContainer } from '@/components/page/PageContainer'

interface Props<T extends string> {
  icon: LucideIcon
  eyebrow?: string
  title: string
  subtitle?: ReactNode
  tabs?: TabDef<T>[]
  tab?: T
  onTab?: (t: T) => void
  subItems?: SubNavItem[]
  sub?: string
  onSub?: (id: string) => void
  actions?: ReactNode
  children: ReactNode
  footer?: string
  maxWidth?: number
}

/** PageBand + optional tab strip + optional left sub-nav + content column. */
export function SettingsLayout<T extends string>({ title, subtitle, tabs, tab, onTab, subItems, sub, onSub, actions, children, footer, maxWidth = 860 }: Props<T>) {
  return (
    <PageContainer>
      <PageBand compact tabsBelow title={title} subtitle={subtitle} actions={<><SimulatedBadge />{actions}</>}
        tabs={tabs && tab && onTab ? <TabStrip bare tabs={tabs} value={tab} onChange={onTab} label={`${title} sections`} /> : undefined} />
      <div className="flex flex-col md:flex-row">
        {subItems && sub !== undefined && onSub && <SubNav items={subItems} value={sub} onChange={onSub} label={`${title} navigation`} />}
        <div className="min-w-0 flex-1 space-y-4 p-4 sm:p-6" style={{ maxWidth: subItems ? undefined : maxWidth + 48 }}><div style={{ maxWidth }} className="space-y-4">{children}</div>{footer && <p className="text-[11px] text-muted-2">{footer}</p>}</div>
      </div>
    </PageContainer>
  )
}
