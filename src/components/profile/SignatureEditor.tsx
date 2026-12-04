import { useRef, useState } from 'react'
import { SaveBar } from '@/components/admin/SaveBar'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { useProfileStore } from '@/stores/profile.store'

const allowed = /<(?!\/?(b|i|u|s|br|strong|em)\b)[^>]*>/gi
/** Strips every tag except basic formatting, plus any attributes. */
export const sanitize = (h: string) => h.replace(allowed, '').replace(/<(b|i|u|s|br|strong|em)\b[^>]*>/gi, '<$1>')

export function SignatureEditor() {
  const saved = useProfileStore((s) => s.signature)
  const patch = useProfileStore((s) => s.patch)
  const ref = useRef<HTMLDivElement>(null)
  const [html, setHtml] = useState(saved)
  const cmd = (c: string) => { ref.current?.focus(); document.execCommand(c); setHtml(sanitize(ref.current?.innerHTML ?? '')) }
  const insert = (v: string) => { ref.current?.focus(); document.execCommand('insertText', false, v); setHtml(sanitize(ref.current?.innerHTML ?? '')) }
  return (
    <div className="space-y-4"><SettingsCard title="Email signature" description="Added to emails you send. Nothing is sent in the demo.">
      <div className="flex flex-wrap gap-1.5 text-xs">{[['bold', 'B'], ['italic', 'I'], ['underline', 'U'], ['strikeThrough', 'S']].map(([c, l]) => <button key={c} type="button" aria-label={c} onMouseDown={(e) => e.preventDefault()} onClick={() => cmd(c)} className="size-8 rounded-md border border-line font-semibold hover:bg-ink/10">{l}</button>)}
        <select aria-label="Insert a value" value="" onChange={(e) => { if (e.target.value) insert(e.target.value) }} className="h-8 rounded-md border border-line bg-paper px-2"><option value="">Insert a value…</option>{['{first_name}', '{company}', '{phone}'].map((v) => <option key={v}>{v}</option>)}</select></div>
      <div ref={ref} contentEditable suppressContentEditableWarning role="textbox" aria-label="Signature" aria-multiline onInput={(e) => setHtml(sanitize(e.currentTarget.innerHTML))} dangerouslySetInnerHTML={{ __html: sanitize(saved) }} className="min-h-24 rounded-lg border border-line bg-paper p-3 text-xs outline-none focus:border-brand" /></SettingsCard>
      <SaveBar dirty={html !== saved} onSave={() => patch({ signature: html })} /></div>
  )
}
