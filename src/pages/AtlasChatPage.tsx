import { useState } from 'react'
import { ArrowLeft, MessageCircle } from 'lucide-react'
import { useAiStore } from '@/stores/ai.store'
import { ChatComposer } from '@/components/chat/ChatComposer'
import { ChatEmptyState } from '@/components/chat/ChatEmptyState'
import { ChatMessageList } from '@/components/chat/ChatMessageList'
import { ChatSidebar } from '@/components/chat/ChatSidebar'
import { ChatToolsMenu } from '@/components/chat/ChatToolsMenu'
import { useChatRunner } from '@/components/chat/useChatRunner'
import { SimulatedBadge } from '@/components/comms/SimulatedBadge'
import { PageBand } from '@/components/page/PageBand'
import { PageContainer } from '@/components/page/PageContainer'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useChatStore } from '@/stores/chat.store'

export default function AtlasChatPage() {
  const aiEnabled = useAiStore((s) => s.aiEnabled)
  const chats = useChatStore((s) => s.chats)
  const activeId = useChatStore((s) => s.activeId)
  const active = chats.find((c) => c.id === activeId) ?? null
  const mobile = useMediaQuery('(max-width: 767px)')
  const [detail, setDetail] = useState(false)
  const { stream, send, stop, busy } = useChatRunner()
  const showList = !mobile || !detail

  return (
    <PageContainer>
      <PageBand icon={MessageCircle} title="Atlas Chat" subtitle={`${chats.length} chats · ${chats.filter((c) => c.sharedWithMe).length} shared with you`} actions={<SimulatedBadge />} />
      <div className="flex h-[calc(100vh-52px-98px)] min-h-[480px]">
        {showList && <ChatSidebar onPicked={() => setDetail(true)} />}
        {(!mobile || detail) && (
          <section aria-label="Conversation" className="flex min-w-0 flex-1 flex-col bg-paper">
            <div className="flex items-center gap-2 border-b border-line px-3 py-2">
              {mobile && <button type="button" aria-label="Back to chats" onClick={() => setDetail(false)} className="rounded-lg p-1.5 hover:bg-ink/10"><ArrowLeft className="size-4" /></button>}
              <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{active?.title ?? 'New chat'}</h2>{active && <ChatToolsMenu chat={active} />}
            </div>
            {active || stream ? <ChatMessageList chat={active ?? { id: 'tmp', title: '', messages: [], sharedWithMe: false, updatedAt: 0 }} stream={stream} /> : <ChatEmptyState onPick={send} />}
            <ChatComposer onSend={send} streaming={busy} onStop={stop} disabled={!aiEnabled} />
          </section>
        )}
      </div>
    </PageContainer>
  )
}
