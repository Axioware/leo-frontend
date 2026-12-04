import { ArrowUp, Square } from 'lucide-react'
import { useState } from 'react'
import { ModeToggle } from '@/components/chat/ModeToggle'

interface Props { onSend: (text: string) => void; streaming: boolean; onStop: () => void; disabled?: boolean }

export function ChatComposer({ onSend, streaming, onStop, disabled }: Props) {
  const [text, setText] = useState('')
  const send = () => { if (text.trim() && !streaming && !disabled) { onSend(text.trim()); setText('') } }
  return (
    <div className="border-t border-line bg-paper p-3">
      <div className="mx-auto max-w-[760px] space-y-2">
        <div className="flex items-end gap-2 rounded-2xl border border-line bg-surface p-2 focus-within:border-brand">
          <textarea aria-label="Message Atlas" rows={1} disabled={disabled} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} placeholder={disabled ? 'Atlas AI is turned off in AI Settings.' : 'Ask about your CRM data, your SOPs or how to use Atlas…'} className="max-h-32 min-h-8 flex-1 resize-none bg-transparent px-2 py-1 text-[13px] outline-none placeholder:text-muted-2" />
          {streaming ? <button type="button" aria-label="Stop" onClick={onStop} className="flex size-8 items-center justify-center rounded-full bg-ink/20"><Square className="size-3.5 fill-current" /></button>
            : <button type="button" aria-label="Send" disabled={!text.trim() || disabled} onClick={send} className="flex size-8 items-center justify-center rounded-full bg-brand-strong text-white disabled:opacity-40"><ArrowUp className="size-4" /></button>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2"><ModeToggle /><p className="text-[10.5px] text-muted-2">Demo responses — no AI is connected.</p></div>
      </div>
    </div>
  )
}
