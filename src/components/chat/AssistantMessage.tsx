import { Copy, Sparkles, ThumbsDown, ThumbsUp } from 'lucide-react'
import { MarkdownRenderer } from '@/components/chat/MarkdownRenderer'
import { useUiStore } from '@/stores/ui.store'
import { cn } from '@/lib/utils'

interface Props { text: string; vote?: 'up' | 'down'; onVote?: (v: 'up' | 'down') => void; streaming?: boolean }

export function AssistantMessage({ text, vote, onVote, streaming }: Props) {
  const toast = useUiStore((s) => s.showToast)
  const btn = 'rounded p-1 text-muted-2 hover:bg-ink/10 hover:text-ink'
  return (
    <div className="group flex gap-3 py-2">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-strong to-blue-700 text-white"><Sparkles className="size-3.5" aria-hidden /></span>
      <div className="min-w-0 flex-1"><MarkdownRenderer text={text} />
        {!streaming && onVote && (
          <div className="mt-1 flex gap-0.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100">
            <button type="button" aria-label="Copy answer" onClick={() => { void navigator.clipboard?.writeText(text); toast('Copied') }} className={btn}><Copy className="size-3.5" /></button>
            <button type="button" aria-label="Good answer" aria-pressed={vote === 'up'} onClick={() => onVote('up')} className={cn(btn, vote === 'up' && 'text-success')}><ThumbsUp className="size-3.5" /></button>
            <button type="button" aria-label="Bad answer" aria-pressed={vote === 'down'} onClick={() => onVote('down')} className={cn(btn, vote === 'down' && 'text-danger')}><ThumbsDown className="size-3.5" /></button>
          </div>
        )}
      </div>
    </div>
  )
}
