import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { seedNotifications } from '@/mocks/admin'
import type { NotificationEvent } from '@/types/admin'

interface NotificationsState {
  events: NotificationEvent[]
  toggle: (id: string, channel: 'app' | 'email' | 'sms') => void
}

export const useNotificationsStore = create<NotificationsState>()(
  persist(
    (set) => ({
      events: seedNotifications(),
      toggle: (id, channel) => set((s) => ({ events: s.events.map((e) => (e.id === id && e.channels[channel] !== null ? { ...e, channels: { ...e.channels, [channel]: !e.channels[channel] } } : e)) })),
    }),
    { name: 'atlas.admin.v1.notifications', version: 1 },
  ),
)
