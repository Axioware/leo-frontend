import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { demoNow } from '@/mocks/now'
import { seedChats } from '@/mocks/records'
import type { ChatMessage, ChatThread } from '@/types/records'

const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 8)}`
export const titleFrom = (text: string) => (text.length > 34 ? `${text.slice(0, 33).trimEnd()}…` : text)

interface ChatState {
  chats: ChatThread[]
  activeId: string | null
  newChat: () => void
  select: (id: string | null) => void
  rename: (id: string, title: string) => void
  remove: (id: string) => void
  addMessage: (m: Omit<ChatMessage, 'id' | 'at'>) => string
  vote: (chatId: string, msgId: string, v: 'up' | 'down') => void
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      chats: seedChats(), activeId: null,
      newChat: () => set({ activeId: null }),
      select: (activeId) => set({ activeId }),
      rename: (id, title) => set((s) => ({ chats: s.chats.map((c) => (c.id === id ? { ...c, title } : c)) })),
      remove: (id) => set((s) => ({ chats: s.chats.filter((c) => c.id !== id), activeId: s.activeId === id ? null : s.activeId })),
      addMessage: (m) => {
        const msg: ChatMessage = { ...m, id: uid('m'), at: demoNow() }
        let id = get().activeId
        if (!id) {
          id = uid('ch')
          set((s) => ({ chats: [{ id: id!, title: titleFrom(m.text), messages: [msg], sharedWithMe: false, updatedAt: msg.at }, ...s.chats], activeId: id }))
        } else set((s) => ({ chats: s.chats.map((c) => (c.id === id ? { ...c, messages: [...c.messages, msg], updatedAt: msg.at } : c)) }))
        return id
      },
      vote: (chatId, msgId, v) => set((s) => ({ chats: s.chats.map((c) => (c.id === chatId ? { ...c, messages: c.messages.map((m) => (m.id === msgId ? { ...m, vote: m.vote === v ? undefined : v } : m)) } : c)) })),
    }),
    { name: 'atlas.records.v1.chat', version: 1 },
  ),
)
