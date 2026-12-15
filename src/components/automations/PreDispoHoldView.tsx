import { InfoCallout } from '@/components/admin/InfoCallout'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { ToggleRow } from '@/components/admin/ToggleRow'
import { useAutomationsStore } from '@/stores/automations.store'
import { useUiStore } from '@/stores/ui.store'

export function PreDispoHoldView() {
  const on = useAutomationsStore((s) => s.preDispo)
  const set = useAutomationsStore((s) => s.set)
  const toast = useUiStore((s) => s.showToast)
  return (
    <div className="space-y-4">
      <ToggleRow label="Pre-operations hold" description="Every contract hands straight to operations. Turn this on to park cash contracts without photos first." checked={on} onChange={(preDispo) => { set({ preDispo }); toast(`Simulated: pre-dispo hold ${preDispo ? 'on' : 'off'}. Nothing runs in the demo.`) }} />
      <SettingsCard title="What it changes"><p className="text-xs text-muted">With the hold on, a cash contract that has no photos on the deal is parked in one column until photos arrive, then moves to operations. Everything else hands off immediately.</p></SettingsCard>
      <SettingsCard title="Where the column is"><p className="text-xs">Under Contract, <b>Pre Operations</b> on Active Leads.</p></SettingsCard>
      {on && <InfoCallout variant="success">Hold is on. Cash contracts without photos park in Pre Operations (text only in the demo).</InfoCallout>}
    </div>
  )
}
