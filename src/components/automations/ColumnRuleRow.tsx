import { Lock } from 'lucide-react'
import { Switch } from '@/components/admin/ToggleRow'
import { InfoPopover } from '@/components/management/InfoPopover'
import { inputCls } from '@/components/forms/FormField'
import type { ColumnAction, ColumnRule, Drip } from '@/types/admin'
import type { Stage } from '@/types/crm'

interface Props { stage: Stage; rule: ColumnRule; drips: Drip[]; botName: string; greets: boolean; locked?: boolean; off?: boolean; onChange: (p: Partial<ColumnRule>) => void }

export function ColumnRuleRow({ stage, rule, drips, botName, greets, locked, off, onChange }: Props) {
  const camp = drips.find((d) => d.id === rule.campaignId)
  const effect = locked ? 'A person has the seller from here on: the bot and campaigns stop.' : rule.action === 'campaign' ? `Starts ${camp?.name ?? 'a campaign'} and stops the campaign that was running.` : rule.action === 'keep' ? 'Whatever is running carries on.' : 'A person has the seller from here on: the bot and campaigns stop.'
  if (off) return <div className="flex items-center gap-2 rounded-lg border border-dashed border-line px-3 py-2 text-xs text-muted"><span className="size-2 rounded-full" style={{ background: stage.color }} />{stage.name}<span className="ml-auto">Off: past the Contact Made line.</span></div>
  return (
    <div className="space-y-2 rounded-lg border border-line px-3 py-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-2"><span className="size-2 rounded-full" style={{ background: stage.color }} /><b>{stage.name}</b>
        {!locked && <span className="rounded-full bg-brand/15 px-2 py-0.5 text-[10px] text-brand">{botName}{greets && ' · greets new leads'}</span>}
        <span className="ml-auto flex items-center gap-3">
          {locked ? <span className="flex items-center gap-1 text-muted"><Lock className="size-3" aria-hidden />Stop bot and campaign · Never asks</span> : (<>
            <select aria-label={`Action for ${stage.name}`} value={rule.action} onChange={(e) => onChange({ action: e.target.value as ColumnAction })} className={`${inputCls} h-8 w-44`}><option value="campaign">Start a campaign</option><option value="keep">Keep what's running</option><option value="stop">Stop bot and campaign</option></select>
            {rule.action === 'campaign' && <select aria-label={`Campaign for ${stage.name}`} value={rule.campaignId} onChange={(e) => onChange({ campaignId: e.target.value })} className={`${inputCls} h-8 w-44`}><option value="">Pick a campaign</option>{drips.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>}
            <label className="flex items-center gap-1.5">Ask first<InfoPopover text="Only a person moving a card on the web is asked before this runs." label="About ask first" /><Switch checked={rule.askFirst} onChange={(askFirst) => onChange({ askFirst })} label={`Ask first for ${stage.name}`} /></label></>)}
        </span></div>
      <p className="text-[11px] text-muted">{effect}</p>
    </div>
  )
}
