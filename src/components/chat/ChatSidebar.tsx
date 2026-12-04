import { useState } from 'react'
import { Plus } from 'lucide-react'
import { ChatHistoryItem } from '@/components/chat/ChatHistoryItem'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useChatStore } from '@/stores/chat.store'
import { useUiStore } from '@/stores/ui.store'
import type { ChatThread } from '@/types/records'

export function ChatSidebar({ onPicked }: { onPicked: () => void }) {
  const chats = useChatStore((s) => s.chats)
  const activeId = useChatStore((s) => s.activeId)
  const { newChat, select, remove } = useChatStore.getState()
  const toast = useUiStore((s) => s.showToast)
  const [q, setQ] = useState('')
  const [share, setShare] = useState<ChatThread | null>(null)
  const [del, setDel] = useState<ChatThread | null>(null)
  const list = [...chats].sort((a, b) => b.updatedAt - a.updatedAt).filter((c) => !q || c.title.toLowerCase().includes(q.toLowerCase()))
  return (
    <aside aria-label="Chat history" className="flex h-full w-full shrink-0 flex-col border-r border-line md:w-[260px] xl:w-[290px]">
      <div className="space-y-2 p-3">
        <button type="button" onClick={() => { newChat(); onPicked() }} className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-brand-strong text-sm font-semibold text-white"><Plus className="size-4" aria-hidden />New Chat</button>
        {chats.length > 8 && <input aria-label="Search chats" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chats" className="h-8 w-full rounded-lg border border-line bg-surface px-3 text-xs" />}
      </div>
      <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-3">
        {list.map((c) => <ChatHistoryItem key={c.id} chat={c} active={c.id === activeId} onSelect={() => { select(c.id); onPicked() }} onShare={() => setShare(c)} onDelete={() => setDel(c)} />)}
        {list.length === 0 && <li className="p-4 text-center text-xs text-muted">No chats.</li>}
      </ul>
      <Dialog open={!!share} onOpenChange={(o) => !o && setShare(null)}><DialogContent className="sm:max-w-sm"><DialogTitle>Share “{share?.title}”</DialogTitle><DialogDescription>Simulated: no real link is created.</DialogDescription>
        <div className="flex justify-end gap-2"><button type="button" onClick={() => setShare(null)} className="h-9 rounded-lg border border-line px-4 text-xs">Close</button><button type="button" onClick={() => { toast('Simulated: link copied. Nothing was shared.'); setShare(null) }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">Copy link</button></div></DialogContent></Dialog>
      <Dialog open={!!del} onOpenChange={(o) => !o && setDel(null)}><DialogContent className="sm:max-w-sm"><DialogTitle>Delete this chat?</DialogTitle><DialogDescription>“{del?.title}” will be removed.</DialogDescription>
        <div className="flex justify-end gap-2"><button type="button" onClick={() => setDel(null)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button><button type="button" onClick={() => { if (del) remove(del.id); setDel(null) }} className="h-9 rounded-lg bg-danger px-4 text-xs font-medium text-white">Delete</button></div></DialogContent></Dialog>
    </aside>
  )
}
