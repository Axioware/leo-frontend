import { SettingsCard } from '@/components/admin/SettingsCard'
import { ChipList } from '@/components/admin/ChipList'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { boardForStage, boardList } from '@/lib/boards'
import { metricDefs } from '@/mocks/admin'
import { useAutomationsStore } from '@/stores/automations.store'
import { stageById } from '@/mocks/crm/pipelines'

export function ReportingMetricsView() {
  const metrics = useAutomationsStore((s) => s.metrics)
  const set = useAutomationsStore((s) => s.set)
  const toggle = (key: string, id: string) => { const cur = metrics[key] ?? []; set({ metrics: { ...metrics, [key]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] } }) }
  return (
    <div className="space-y-4">
      <p className="text-xs text-muted">Which columns count as each milestone in the reports. (Stored locally; the demo reports keep their own definitions.)</p>
      {['Acquisitions', 'Dispositions'].map((g) => (
        <SettingsCard key={g} title={g}>
          {metricDefs.filter((m) => m.group === g).map((m) => (
            <div key={m.key} className="flex flex-wrap items-center gap-3 border-b border-line py-2 text-xs last:border-0">
              <span className="w-36 shrink-0"><b>{m.title}</b><span className="block text-[10.5px] text-muted">{m.def}</span></span>
              <span className="min-w-0 flex-1"><ChipList empty="No column yet" items={(metrics[m.key] ?? []).map((id) => `${stageById(id)?.name} · ${boardForStage(id)?.name}`)} /></span>
              <Popover><PopoverTrigger className="text-brand hover:underline" aria-label={`Edit columns for ${m.title}`}>Edit columns</PopoverTrigger>
                <PopoverContent align="end" className="max-h-80 w-64 gap-0 overflow-y-auto border border-line bg-surface p-2">{boardList.map((p) => <div key={p.id}><p className="text-eyebrow px-2 pt-2 pb-1">{p.name}</p>{p.stages.map((s) => <label key={s.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 hover:bg-ink/5"><input type="checkbox" checked={(metrics[m.key] ?? []).includes(s.id)} onChange={() => toggle(m.key, s.id)} className="accent-[var(--brand-strong)]" />{s.name}</label>)}</div>)}</PopoverContent></Popover>
            </div>
          ))}
        </SettingsCard>
      ))}
    </div>
  )
}
