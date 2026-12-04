import { Bell } from 'lucide-react'
import { AlertItem } from '@/components/tasks/AlertItem'
import { EmptyState } from '@/components/data-table/EmptyState'
import { useTasksStore } from '@/stores/tasks.store'
import { useUiStore } from '@/stores/ui.store'

export function AlertsList() {
  const alerts = useTasksStore((s) => s.alerts).filter((a) => !a.cleared)
  const muted = useTasksStore((s) => s.mutedAlertTypes)
  const { markAlert, clearAlert, markAllAlerts, toggleMuteType } = useTasksStore.getState()
  const toast = useUiStore((s) => s.showToast)
  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface">
      <header className="flex items-center justify-between border-b border-line px-4 py-3"><h2 className="text-sm font-semibold">Alerts</h2><button type="button" onClick={markAllAlerts} className="text-xs text-brand hover:underline">Mark all</button></header>
      {alerts.length === 0 ? <EmptyState icon={Bell} title="You're all caught up." /> : (
        <ul>{alerts.map((a) => <AlertItem key={a.id} alert={a} muted={muted.includes(a.type)} onRead={() => markAlert(a.id)} onClear={() => clearAlert(a.id)} onMute={() => toast(toggleMuteType(a.type) ? 'Simulated: these notifications are muted locally.' : 'These notifications are back on.')} />)}</ul>
      )}
    </section>
  )
}
