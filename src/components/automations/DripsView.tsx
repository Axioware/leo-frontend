import { useState } from 'react'
import { DripEditor } from '@/components/automations/DripEditor'
import { DripList } from '@/components/automations/DripList'
import { newAction } from '@/components/automations/DripStepCard'
import { EmptyState } from '@/components/data-table/EmptyState'
import { useAutomationsStore } from '@/stores/automations.store'

export function DripsView() {
  const drips = useAutomationsStore((s) => s.drips)
  const upsert = useAutomationsStore((s) => s.upsert)
  const [id, setId] = useState<string | null>(drips[0]?.id ?? null)
  const cur = drips.find((d) => d.id === id) ?? null
  const create = () => {
    const d = { id: `d_${Math.random().toString(36).slice(2, 7)}`, name: 'New campaign', stageId: '', active: false, stopOnReply: true, useBotOpener: false, loopDays: 0, hoursOverride: null, daysOverride: null, sendImmediately: true, textsFrom: 'auto', emailsFrom: 'rep' as const, leadCount: 0, steps: [{ id: `s_${Date.now()}`, delayValue: 1, delayUnit: 'days' as const, actions: [newAction()] }] }
    upsert('drips', d); setId(d.id)
  }
  return (
    <div className="flex flex-col gap-4 lg:flex-row">
      <DripList drips={drips} activeId={id} onPick={setId} onNew={create} />
      {cur ? <DripEditor key={cur.id} drip={cur} onDeleted={() => setId(drips.find((d) => d.id !== cur.id)?.id ?? null)} /> : <div className="flex-1"><EmptyState title="No campaign selected" description="Pick one on the left or create a new one." /></div>}
    </div>
  )
}
