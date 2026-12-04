import { useState } from 'react'
import { LeadFilterEditor } from '@/components/automations/LeadFilterEditor'
import { SubNav } from '@/components/admin/SubNav'
import { useAutomationsStore } from '@/stores/automations.store'

export function LeadFilteringView() {
  const filters = useAutomationsStore((s) => s.leadFilters)
  const [id, setId] = useState(filters[0]?.id ?? '')
  const cur = filters.find((f) => f.id === id) ?? filters[0]
  return (
    <div className="flex flex-col md:flex-row md:gap-4">
      <div className="md:w-60 md:shrink-0"><SubNav label="Lead filters" value={cur?.id ?? ''} onChange={setId} items={filters.map((f) => ({ id: f.id, title: f.name, subtitle: f.summary, right: f.enabled ? 'On' : 'Off' }))} /></div>
      <div className="min-w-0 flex-1">{cur && <LeadFilterEditor key={cur.id} filter={cur} />}</div>
    </div>
  )
}
