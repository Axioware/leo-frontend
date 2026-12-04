import { Trash2 } from 'lucide-react'
import { Switch } from '@/components/admin/ToggleRow'
import type { StageAutomation } from '@/types/admin'

export function AutomationRuleCard({ rule, onToggle, onRemove }: { rule: StageAutomation; onToggle: (on: boolean) => void; onRemove: () => void }) {
  return (
    <div className="rounded-lg border border-line bg-paper/40 p-3 text-xs">
      <div className="flex items-center gap-2"><b className="flex-1">{rule.title}</b><Switch checked={rule.enabled} onChange={onToggle} label={`${rule.title} enabled`} />
        <button type="button" aria-label={`Remove ${rule.title}`} onClick={onRemove} className="text-muted-2 hover:text-danger"><Trash2 className="size-3.5" /></button></div>
      <p className="mt-1 text-muted">{rule.effect}</p>
      <p className="mt-1 text-[10.5px] text-muted-2">{rule.fired ? `went off ${rule.fired} times, last ${rule.lastDays}d ago` : 'has not gone off yet'}</p>
    </div>
  )
}
