import { BadgeCheck, ChartNoAxesCombined, ClipboardCheck, ClipboardList, Columns3, LayoutDashboard, Megaphone, Table2, Target, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export type ReportTab = 'overview' | 'detailed' | 'leads' | 'stages' | 'deals' | 'manager' | 'marketing' | 'scorecards' | 'goals'

export const reportTabs: { value: ReportTab; label: string; icon: LucideIcon; subtitle: string }[] = [
  { value: 'overview', label: 'Overview', icon: LayoutDashboard, subtitle: 'New & untouched leads' },
  { value: 'detailed', label: 'Detailed', icon: ChartNoAxesCombined, subtitle: 'Funnel, attribution & team output' },
  { value: 'leads', label: 'Leads', icon: Table2, subtitle: 'Every lead that came in, with any of its fields' },
  { value: 'stages', label: 'Pipeline Stages', icon: Columns3, subtitle: 'How many leads are in each stage right now' },
  { value: 'deals', label: 'Active Deals', icon: ClipboardCheck, subtitle: 'Every deal under contract, and where its paperwork stands' },
  { value: 'manager', label: 'Manager Analysis', icon: BadgeCheck, subtitle: 'Call reviews, by rep and then by lead' },
  { value: 'marketing', label: 'Marketing', icon: Megaphone, subtitle: 'Ad spend against contracts closed' },
  { value: 'scorecards', label: 'Scorecards', icon: ClipboardList, subtitle: 'Every rep, period by period, against their own goals' },
  { value: 'goals', label: 'Goals', icon: Target, subtitle: 'What My KPIs and the Scorecards measure each rep against' },
]

export function ReportsNav({ value, onChange }: { value: ReportTab; onChange: (t: ReportTab) => void }) {
  return (
    <nav aria-label="Report tabs" className="lg:sticky lg:top-[112px] lg:self-start">
      <ul className="flex gap-1 overflow-x-auto border-b border-line p-2 lg:w-[210px] lg:flex-col lg:overflow-visible lg:border-r lg:border-b-0 lg:p-3">
        {reportTabs.map((t) => {
          const active = t.value === value
          return (
            <li key={t.value} className="shrink-0">
              <button
                type="button" onClick={() => onChange(t.value)} aria-current={active ? 'page' : undefined}
                className={cn('flex h-10 w-full items-center gap-2.5 rounded-lg border px-2 text-xs font-medium transition-colors', active ? 'border-line bg-surface text-ink' : 'border-transparent text-muted hover:bg-ink/5 hover:text-ink')}
              >
                <span className={cn('flex size-7 items-center justify-center rounded-lg', active ? 'bg-brand/15 text-brand' : 'bg-ink/5')}><t.icon className="size-3.5" aria-hidden /></span>
                <span className="whitespace-nowrap">{t.label}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
