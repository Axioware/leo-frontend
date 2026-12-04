import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AddAutomationMenu } from '@/components/automations/AddAutomationMenu'
import { AutomationRuleCard } from '@/components/automations/AutomationRuleCard'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { boardList } from '@/lib/boards'
import { useAiStore } from '@/stores/ai.store'
import { useAutomationsStore } from '@/stores/automations.store'
import { useCrmStore } from '@/stores/crm.store'
import { cn } from '@/lib/utils'

export function StageAutomationsView() {
  const navigate = useNavigate()
  const rules = useAutomationsStore((s) => s.stageAutomations)
  const colRules = useAutomationsStore((s) => s.columnRules)
  const timeRules = useAutomationsStore((s) => s.timeRules)
  const leads = useCrmStore((s) => s.leads)
  const { upsert, remove } = useAutomationsStore.getState()
  const bot = useAiStore((s) => s.bots[0])
  const drips = useAutomationsStore((s) => s.drips)
  const [boardId, setBoardId] = useState('active')
  const board = boardList.find((b) => b.id === boardId) ?? boardList[0]
  const count = (id: string) => leads.filter((l) => !l.archived && board.stages.some((s) => s.id === id) && l.stageId === id).length
  const total = board.stages.reduce((n, s) => n + rules.filter((r) => r.stageId === s.id).length, 0)
  return (
    <div className="space-y-4">
      {(['acq', 'dispo'] as const).map((side) => (
        <div key={side} className="flex flex-wrap items-center gap-2"><span className="text-eyebrow w-24">{side === 'acq' ? 'Acquisitions' : 'Dispositions'}</span>
          {boardList.filter((b) => b.board === side).map((b) => <button key={b.id} type="button" aria-pressed={boardId === b.id} onClick={() => setBoardId(b.id)} className={cn('inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs', boardId === b.id ? 'bg-brand-strong text-white' : 'border border-line text-muted hover:text-ink')}>{b.name}<span className="rounded-full bg-white/15 px-1.5 text-[10px]">{b.stages.reduce((n, s) => n + count(s.id), 0)}</span></button>)}</div>
      ))}
      <h2 className="text-sm font-semibold">{board.name} · {board.stages.length} columns · {total} automation{total === 1 ? '' : 's'}</h2>
      <p className="text-xs text-muted">The bot and campaigns on each column are under <button type="button" onClick={() => navigate('/automations/pipelines?s=followup')} className="text-brand hover:underline">Seller follow-up</button>.</p>
      {board.stages.map((s) => {
        const mine = rules.filter((r) => r.stageId === s.id)
        const cr = colRules[s.id]
        const tr = timeRules.filter((t) => t.stageId === s.id)
        return (
          <SettingsCard key={s.id} title={s.name} description={cr?.action === 'campaign' ? `Seller follow-up: ${bot.name} · Starts ${drips.find((d) => d.id === cr.campaignId)?.name ?? 'a campaign'}` : `Seller follow-up: ${bot.name} · ${cr?.action === 'stop' ? 'Stops bot and campaign' : "Keeps what's running"}`}
            right={<span className="text-[11px] text-muted">{mine.length} automation{mine.length === 1 ? '' : 's'}</span>}>
            {mine.length === 0 && tr.length === 0 && <p className="text-xs text-muted">Nothing runs here.</p>}
            {tr.length > 0 && <div><p className="text-eyebrow mb-1">While a card waits here</p>{tr.map((t) => <p key={t.id} className="rounded-lg bg-ink/5 px-3 py-2 text-xs">{t.trigger}: {t.threshold} {t.unit} · {t.enabled ? 'On' : 'Off'} <button type="button" onClick={() => navigate('/automations/pipelines?s=time-rules')} className="ml-2 text-brand">Edit</button></p>)}</div>}
            <div className="space-y-2">{mine.map((r) => <AutomationRuleCard key={r.id} rule={r} onToggle={(enabled) => upsert('stageAutomations', { ...r, enabled })} onRemove={() => remove('stageAutomations', r.id)} />)}</div>
            <AddAutomationMenu stageId={s.id} />
            <p className="text-[10.5px] text-muted-2">Atlas's own: <span className="rounded-full bg-ink/10 px-2 py-0.5">Stamp time in column</span> <span className="rounded-full bg-ink/10 px-2 py-0.5">Log the move</span> <button type="button" onClick={() => navigate('/automations/lead-filtering')} className="ml-1 text-brand">Edit in Lead Filtering</button></p>
          </SettingsCard>
        )
      })}
    </div>
  )
}
