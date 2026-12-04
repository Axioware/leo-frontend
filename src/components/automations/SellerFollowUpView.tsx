import { Fragment } from 'react'
import { BotRowCard } from '@/components/automations/BotRowCard'
import { ColumnRuleRow } from '@/components/automations/ColumnRuleRow'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { InfoPopover } from '@/components/management/InfoPopover'
import { boardList } from '@/lib/boards'
import { defaultRule } from '@/mocks/admin'
import { useAiStore } from '@/stores/ai.store'
import { useAutomationsStore } from '@/stores/automations.store'

export function SellerFollowUpView() {
  const rules = useAutomationsStore((s) => s.columnRules)
  const drips = useAutomationsStore((s) => s.drips)
  const botCols = useAutomationsStore((s) => s.botColumns)
  const setRule = useAutomationsStore((s) => s.setRule)
  const bot = useAiStore((s) => s.bots[0])
  return (
    <div className="space-y-4">
      <p className="flex items-center gap-2 text-xs text-muted">What a card landing on each column does to the bot and the campaigns.<InfoPopover text="Rules run when a card lands on the column. Nothing runs in the demo." label="About seller follow-up" /></p>
      <BotRowCard />
      {boardList.filter((p) => p.board === 'acq').map((p) => {
        const lineIdx = p.id === 'active' ? p.stages.findIndex((s) => s.id === 'a-contact') : -1
        return (
          <SettingsCard key={p.id} title={p.name} description={`${p.stages.length} columns`}>
            <div className="space-y-2">{p.stages.map((s, i) => (
              <Fragment key={s.id}>
                <ColumnRuleRow stage={s} rule={rules[s.id] ?? defaultRule()} drips={drips} botName={bot.name} greets={botCols.includes(s.id)} locked={p.id === 'dead'} off={lineIdx >= 0 && i > lineIdx} onChange={(patch) => setRule(s.id, patch)} />
                {i === lineIdx && <div role="separator" className="flex items-center gap-2 py-1 text-[11px] text-amber-300"><span className="h-px flex-1 bg-amber-500/40" />Contact Made line: from here on, the bot and campaigns are off<span className="h-px flex-1 bg-amber-500/40" /></div>}
              </Fragment>
            ))}</div>
          </SettingsCard>
        )
      })}
      <p className="text-[11px] text-muted">Only a person moving a card on the web is asked. Moves made by automations, the API and webhooks never stop to ask.</p>
    </div>
  )
}
