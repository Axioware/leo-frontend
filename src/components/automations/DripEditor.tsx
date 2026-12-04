import { useEffect, useState } from 'react'
import { BarChart3, Check } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { DirtyGuard } from '@/components/admin/DirtyGuard'
import { InfoCallout } from '@/components/admin/InfoCallout'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { ToggleRow } from '@/components/admin/ToggleRow'
import { DripSendingHoursCard } from '@/components/automations/DripSendingHoursCard'
import { DripStatsDrawer } from '@/components/automations/DripStatsDrawer'
import { DripStepList } from '@/components/automations/DripStepList'
import { FormField, inputCls } from '@/components/forms/FormField'
import { boardForStage, boardList, stageOptionGroups } from '@/lib/boards'
import { lines } from '@/mocks/comms/lines'
import { useAutomationsStore } from '@/stores/automations.store'
import { useUiStore } from '@/stores/ui.store'
import type { Drip } from '@/types/admin'

export function DripEditor({ drip, onDeleted }: { drip: Drip; onDeleted: () => void }) {
  const navigate = useNavigate()
  const { upsert, remove } = useAutomationsStore.getState()
  const toast = useUiStore((s) => s.showToast)
  const [draft, setDraft] = useState(drip)
  const [stats, setStats] = useState(false)
  const [del, setDel] = useState(false)
  useEffect(() => setDraft(drip), [drip])
  const dirty = JSON.stringify(draft) !== JSON.stringify(drip)
  const set = (p: Partial<Drip>) => setDraft((d) => ({ ...d, ...p }))
  const board = boardForStage(draft.stageId)?.id ?? boardList[0].id
  const valid = draft.name.trim().length > 0 && !!draft.stageId

  return (
    <div className="min-w-0 flex-1 space-y-4">
      <DirtyGuard dirty={dirty} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={!dirty || !valid} onClick={() => { upsert('drips', draft); toast('Saved locally.') }} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-60">{dirty ? 'Save' : <><Check className="size-3.5 text-success" aria-hidden />Saved</>}</button>
        <button type="button" onClick={() => setStats(true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs hover:bg-ink/10"><BarChart3 className="size-3.5" aria-hidden />Stats</button>
        <span className="text-[11px] text-muted">Merge fields: type {'{'} in any message box to pick one</span>
      </div>
      <SettingsCard title="Campaign" footer={<button type="button" onClick={() => setDel(true)} className="text-xs text-danger">Delete campaign</button>}>
        <FormField label="Campaign Name*" error={draft.name.trim() ? undefined : 'Name it'}><input aria-label="Campaign name" value={draft.name} onChange={(e) => set({ name: e.target.value })} className={inputCls} /></FormField>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Starts on board*"><select aria-label="Starts on board" value={board} onChange={(e) => set({ stageId: boardList.find((p) => p.id === e.target.value)?.stages[0].id ?? '' })} className={inputCls}>{boardList.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></FormField>
          <FormField label="Column"><select aria-label="Column" value={draft.stageId} onChange={(e) => set({ stageId: e.target.value })} className={inputCls}><option value="">Pick a column</option>{stageOptionGroups().map((g) => <optgroup key={g.board} label={g.board}>{g.stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</optgroup>)}</select></FormField>
        </div>
        <p className="text-[11px] text-muted">A card landing here starts it. <button type="button" onClick={() => navigate('/automations/pipelines?s=followup')} className="text-brand hover:underline">See this column in Seller follow-up</button></p>
        <InfoCallout>The bot greets brand-new leads on its own. Turn on the bot's opener to let it send Step 1, then this campaign takes over.</InfoCallout>
        <ToggleRow label="Active" description="Local only: no messages will be sent." checked={draft.active} onChange={(active) => { set({ active }); toast(`Simulated: campaign marked ${active ? 'active' : 'inactive'}. No messages will be sent.`) }} />
        <ToggleRow label="Stop on reply" description="A reply from the seller pauses the campaign." checked={draft.stopOnReply} onChange={(stopOnReply) => set({ stopOnReply })} />
        <ToggleRow label="Use the bot's opener" description="Step 1 is the bot's greeting." checked={draft.useBotOpener} onChange={(useBotOpener) => set({ useBotOpener })} />
        <label className="flex items-center gap-2 text-xs">Loop every<input type="number" min={0} aria-label="Loop every days" value={draft.loopDays} onChange={(e) => set({ loopDays: Math.max(0, Number(e.target.value) || 0) })} className="h-8 w-16 rounded-lg border border-line bg-paper px-2" />days (0 = run once)</label>
      </SettingsCard>
      <DripSendingHoursCard drip={draft} onChange={set} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SettingsCard title="Texts from"><select aria-label="Texts from" value={draft.textsFrom} onChange={(e) => set({ textsFrom: e.target.value })} className={inputCls}><option value="auto">Automatic, your Bot, Drip &amp; Dialer line ((949) 555-0144)</option>{lines.map((l) => <option key={l.id} value={l.id}>{l.label} ({l.number})</option>)}</select></SettingsCard>
        <SettingsCard title="Emails from"><select aria-label="Emails from" value={draft.emailsFrom} onChange={(e) => set({ emailsFrom: e.target.value as Drip['emailsFrom'] })} className={inputCls}><option value="rep">The lead's assigned rep's mailbox</option><option value="fixed">A fixed mailbox</option></select></SettingsCard>
      </div>
      <h3 className="text-sm font-semibold">Steps</h3>
      <DripStepList steps={draft.steps} onChange={(steps) => set({ steps })} />
      <DripStatsDrawer drip={draft} open={stats} onClose={() => setStats(false)} />
      <ConfirmDialog open={del} onOpenChange={setDel} title="Delete this campaign?" description="Leads in it stop receiving its messages. This is local only." confirmLabel="Delete campaign" onConfirm={() => { remove('drips', draft.id); onDeleted() }} />
    </div>
  )
}
