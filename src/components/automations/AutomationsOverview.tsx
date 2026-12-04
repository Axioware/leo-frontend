import { ChevronDown } from 'lucide-react'
import { StatCard } from '@/components/ui-shared/StatCard'
import { useAutomationsStore } from '@/stores/automations.store'
import { cn } from '@/lib/utils'

/** [INFERRED] Collapsible stat strip. */
export function AutomationsOverview({ alwaysOpen }: { alwaysOpen?: boolean }) {
  const s = useAutomationsStore()
  const open = alwaysOpen || s.overviewOpen
  const sevenDays = Date.now() - 7 * 86_400_000
  return (
    <section aria-label="Overview" className="space-y-2">
      {!alwaysOpen && <button type="button" aria-expanded={open} onClick={() => s.set({ overviewOpen: !open })} className="flex items-center gap-1 text-xs text-muted hover:text-ink"><ChevronDown className={cn('size-3.5 transition-transform', !open && '-rotate-90')} aria-hidden />Overview</button>}
      {open && <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Active drips" value={s.drips.filter((d) => d.active).length} /><StatCard label="Leads in drips" value={s.drips.reduce((a, d) => a + d.leadCount, 0)} />
        <StatCard label="Active rules" value={s.stageAutomations.filter((r) => r.enabled).length + s.timeRules.filter((r) => r.enabled).length} /><StatCard label="Rule triggers (14d)" value={s.stageAutomations.reduce((a, r) => a + (r.lastDays !== null && r.lastDays <= 14 ? r.fired : 0), 0)} />
        <StatCard label="Webhook deliveries (7d)" value={s.deliveries.filter((d) => d.at > sevenDays - 30 * 86_400_000).length} />
      </div>}
    </section>
  )
}
