import { Eye } from 'lucide-react'
import { MergeFieldPicker } from '@/components/comms/MergeFieldPicker'
import { useTokenPicker } from '@/components/comms/useTokenPicker'
import { SegmentedControl } from '@/components/ui-shared/SegmentedControl'
import { allMergeFields, renderMergeFields, type MergeContext } from '@/lib/merge-fields'
import type { FollowUp, MessageTemplate } from '@/types/comms'

interface Props {
  templates: MessageTemplate[]
  followUps: FollowUp[]
  channel: 'text' | 'email'
  subject: string
  body: string
  followUpId: string | null
  context: MergeContext
  onChange: (p: { channel?: 'text' | 'email'; subject?: string; body?: string; followUpId?: string | null }) => void
  onPreview: () => void
  onBuildFollowUp: () => void
}

export function BlastComposer({ templates, followUps, channel, subject, body, followUpId, context, onChange, onPreview, onBuildFollowUp }: Props) {
  const picker = useTokenPicker({ text: body, setText: (t) => onChange({ body: t }), trigger: '{', items: allMergeFields.map((f) => ({ id: f, label: `{{${f}}}`, insert: `{{${f}}}` })) })
  const rendered = renderMergeFields(body, context)
  const segments = Math.max(1, Math.ceil(rendered.length / 160))
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Saved templates">
        {templates.length === 0 && <span className="text-xs text-muted">No templates yet. Make one in the Templates tab.</span>}
        {templates.map((t) => <button key={t.id} type="button" onClick={() => onChange({ channel: t.channel, subject: t.subject ?? '', body: t.body })} className="rounded-full border border-line px-3 py-1 text-[11px] hover:bg-ink/10">{t.name}</button>)}
      </div>
      <SegmentedControl<'text' | 'email'> label="Send as" value={channel} onChange={(c) => onChange({ channel: c })} options={[{ value: 'text', label: 'Text' }, { value: 'email', label: 'Email' }]} />
      {channel === 'email' && <input aria-label="Subject" value={subject} onChange={(e) => onChange({ subject: e.target.value })} placeholder="Subject" className="h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs" />}
      <div className="relative">
        <textarea aria-label="Message" rows={5} value={body} onChange={(e) => onChange({ body: e.target.value })} onKeyDown={(e) => { picker.onKeyDown(e) }} placeholder={`Write your pitch… ("{" for a value)`} className="w-full resize-y rounded-lg border border-line bg-paper p-2.5 text-xs outline-none focus-visible:border-brand" />
        {picker.open && <MergeFieldPicker items={picker.items} active={picker.active} onPick={picker.pick} label="Merge fields" />}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted">
        {channel === 'text' && <span>{rendered.length} characters · {segments} segment{segments === 1 ? '' : 's'}</span>}
        <button type="button" onClick={onPreview} disabled={!body.trim()} className="ml-auto inline-flex items-center gap-1 text-brand hover:underline disabled:opacity-40"><Eye className="size-3.5" aria-hidden />Preview</button>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <label className="flex items-center gap-2 text-muted">Follow-up
          <select aria-label="Follow-up" value={followUpId ?? ''} onChange={(e) => onChange({ followUpId: e.target.value || null })} className="h-8 rounded-md border border-line bg-paper px-2 text-xs text-ink"><option value="">No follow-up</option>{followUps.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
        <button type="button" onClick={onBuildFollowUp} className="text-brand hover:underline">Build a new follow-up</button>
      </div>
    </div>
  )
}
