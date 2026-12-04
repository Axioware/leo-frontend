import { Share2, Trash2 } from 'lucide-react'
import type { ChatThread } from '@/types/records'
import { cn } from '@/lib/utils'

interface Props { chat: ChatThread; active: boolean; onSelect: () => void; onShare: () => void; onDelete: () => void }

export function ChatHistoryItem({ chat, active, onSelect, onShare, onDelete }: Props) {
  return (
    <li className={cn('group flex items-center gap-1 rounded-lg px-2', active ? 'bg-brand/15' : 'hover:bg-ink/5')}>
      <button type="button" onClick={onSelect} aria-current={active} className="min-w-0 flex-1 truncate py-2 text-left text-xs">{chat.title}{chat.sharedWithMe && <span className="ml-1.5 rounded bg-ink/10 px-1 text-[9px] text-muted">shared</span>}</button>
      <span className="hidden shrink-0 gap-0.5 group-hover:flex group-focus-within:flex">
        <button type="button" aria-label={`Share ${chat.title}`} onClick={onShare} className="rounded p-1 text-muted hover:text-ink"><Share2 className="size-3.5" /></button>
        <button type="button" aria-label={`Delete ${chat.title}`} onClick={onDelete} className="rounded p-1 text-muted hover:text-danger"><Trash2 className="size-3.5" /></button>
      </span>
    </li>
  )
}
