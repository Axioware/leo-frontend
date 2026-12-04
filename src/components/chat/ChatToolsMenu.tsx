import { MoreHorizontal } from 'lucide-react'
import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { useChatStore } from '@/stores/chat.store'
import { useUiStore } from '@/stores/ui.store'
import type { ChatThread } from '@/types/records'

/** [INFERRED] Rename / Share / Delete. */
export function ChatToolsMenu({ chat }: { chat: ChatThread }) {
  const { rename, remove } = useChatStore.getState()
  const toast = useUiStore((s) => s.showToast)
  const [renaming, setRenaming] = useState(false)
  const [title, setTitle] = useState(chat.title)
  return (
    <>
      <DropdownMenu><DropdownMenuTrigger aria-label="Chat tools" className="rounded-lg p-1.5 text-muted hover:bg-ink/10 hover:text-ink"><MoreHorizontal className="size-4" /></DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40 border border-line bg-surface">
          <DropdownMenuItem onClick={() => { setTitle(chat.title); setRenaming(true) }}>Rename chat</DropdownMenuItem><DropdownMenuItem onClick={() => toast('Simulated: link copied. Nothing was shared.')}>Share</DropdownMenuItem><DropdownMenuItem className="text-danger" onClick={() => remove(chat.id)}>Delete</DropdownMenuItem>
        </DropdownMenuContent></DropdownMenu>
      <Dialog open={renaming} onOpenChange={setRenaming}><DialogContent className="sm:max-w-sm"><DialogTitle>Rename chat</DialogTitle><DialogDescription>Only you see this title.</DialogDescription>
        <input aria-label="Chat title" value={title} onChange={(e) => setTitle(e.target.value)} className="h-9 rounded-lg border border-line bg-paper px-3 text-xs" />
        <div className="flex justify-end gap-2"><button type="button" onClick={() => setRenaming(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button><button type="button" disabled={!title.trim()} onClick={() => { rename(chat.id, title.trim()); setRenaming(false) }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Save</button></div></DialogContent></Dialog>
    </>
  )
}
