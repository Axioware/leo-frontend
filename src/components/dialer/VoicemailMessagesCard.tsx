import { FormRow, selectCls } from '@/components/dialer/FormRow'
import { useDialerStore } from '@/stores/dialer.store'
import { useBlastStore } from '@/stores/blast.store'

/** No recorded voicemail exists in the demo, so the "recorded message" options stay disabled. */
export function VoicemailMessagesCard() {
  const c = useDialerStore((s) => s.config)
  const templates = useBlastStore((s) => s.templates).filter((t) => t.channel === 'text')
  const { setConfig } = useDialerStore.getState()
  return (
    <>
      <FormRow label="If a voicemail answers">
        <select aria-label="If a voicemail answers" className={selectCls} value={c.voicemail} onChange={(e) => setConfig({ voicemail: e.target.value as 'hangup' | 'recorded' })}><option value="hangup">Hang up</option><option value="recorded" disabled>Leave my recorded voicemail (needs a recording)</option></select>
      </FormRow>
      <FormRow label="If a second person answers">
        <select aria-label="If a second person answers" className={selectCls} value={c.secondPerson} onChange={(e) => setConfig({ secondPerson: e.target.value as 'hangup' | 'message' })}><option value="hangup">Hang up</option><option value="message" disabled>Play my message (needs a recording)</option></select>
      </FormRow>
      <FormRow label="If they miss the call">
        <select aria-label="If they miss the call" className={selectCls} value={c.missText} onChange={(e) => setConfig({ missText: e.target.value as 'none' | 'template', templateId: e.target.value === 'none' ? null : c.templateId ?? templates[0]?.id ?? null })}><option value="none">Don't text them</option><option value="template" disabled={templates.length === 0}>Send a template</option></select>
        {templates.length === 0 && <p className="mt-1 text-[11px] text-muted">No text templates yet. <span className="text-brand">Make one in Settings → Templates</span></p>}
        {c.missText === 'template' && templates.length > 0 && <select aria-label="Template" className={`${selectCls} mt-2`} value={c.templateId ?? ''} onChange={(e) => setConfig({ templateId: e.target.value })}>{templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>}
      </FormRow>
    </>
  )
}
