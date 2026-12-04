import { useNavigate } from 'react-router-dom'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { ChipList } from '@/components/admin/ChipList'
import { StatusPill } from '@/components/admin/StatusPill'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { boardList, stageLabel } from '@/lib/boards'
import { useAiStore } from '@/stores/ai.store'
import { useAutomationsStore } from '@/stores/automations.store'

export function BotRowCard() {
  const navigate = useNavigate()
  const bot = useAiStore((s) => s.bots[0])
  const cols = useAutomationsStore((s) => s.botColumns)
  const set = useAutomationsStore((s) => s.set)
  const toggle = (id: string) => set({ botColumns: cols.includes(id) ? cols.filter((c) => c !== id) : [...cols, id] })
  return (
    <SettingsCard title="Bots" description="Who answers sellers, column by column." right={<button type="button" onClick={() => navigate('/settings/ai?s=bot')} className="h-8 rounded-lg border border-line px-3 text-xs hover:bg-ink/10">Edit bots</button>}>
      <div className="space-y-2 text-xs">
        <div className="flex items-start justify-between gap-3 rounded-lg border border-line p-3"><span><b>{bot.name}</b> <StatusPill status={bot.on ? 'On' : 'Off'} /><span className="block text-[11px] text-muted">Default bot: every column without a bot of its own. Greets brand-new leads.</span></span></div>
        <div className="rounded-lg border border-line p-3"><div className="flex items-center justify-between gap-2"><b>Greets new sellers</b>
          <Popover><PopoverTrigger className="text-brand hover:underline">Change columns</PopoverTrigger>
            <PopoverContent align="end" className="max-h-72 w-60 gap-0 overflow-y-auto border border-line bg-surface p-2">{boardList.filter((p) => p.board === 'acq').flatMap((p) => p.stages.map((s) => <label key={s.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 hover:bg-ink/5"><input type="checkbox" checked={cols.includes(s.id)} onChange={() => toggle(s.id)} className="accent-[var(--brand-strong)]" />{p.name} · {s.name}</label>))}</PopoverContent></Popover></div>
          <div className="mt-2"><ChipList items={cols.map((c) => `Every column · ${stageLabel(c)}`.replace('Every column · ', ''))} /></div></div>
      </div>
    </SettingsCard>
  )
}
