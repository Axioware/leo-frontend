import { useEffect, useRef, useState } from 'react'
import { ArrowDown } from 'lucide-react'
import { AssistantMessage } from '@/components/chat/AssistantMessage'
import { ChatBubble } from '@/components/chat/ChatBubble'
import { TypingIndicator } from '@/components/chat/TypingIndicator'
import type { StreamState } from '@/components/chat/useChatRunner'
import { useChatStore } from '@/stores/chat.store'
import type { ChatThread } from '@/types/records'

export function ChatMessageList({ chat, stream }: { chat: ChatThread; stream: StreamState | null }) {
  const ref = useRef<HTMLDivElement>(null)
  const [away, setAway] = useState(false)
  const vote = useChatStore((s) => s.vote)
  useEffect(() => { ref.current?.scrollTo({ top: ref.current.scrollHeight }) }, [chat.messages.length, stream?.text])
  return (
    <div className="relative min-h-0 flex-1">
      <div ref={ref} role="log" aria-live="polite" aria-label="Conversation" onScroll={(e) => { const el = e.currentTarget; setAway(el.scrollHeight - el.scrollTop - el.clientHeight > 120) }} className="h-full overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-[760px]">
          {chat.messages.map((m) => m.role === 'user' ? <ChatBubble key={m.id} text={m.text} /> : <AssistantMessage key={m.id} text={m.text} vote={m.vote} onVote={(v) => vote(chat.id, m.id, v)} />)}
          {stream?.phase === 'typing' && <TypingIndicator />}
          {stream?.phase === 'streaming' && <AssistantMessage text={stream.text} streaming />}
        </div>
      </div>
      {away && <button type="button" onClick={() => ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: 'smooth' })} className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-brand-strong px-3 py-1 text-[11px] text-white shadow-lg"><ArrowDown className="size-3" aria-hidden />Jump to latest</button>}
    </div>
  )
}
