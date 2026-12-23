import { create } from 'zustand'

export type NotificationType = 'streak' | 'mock' | 'squad' | 'system' | 'achievement'

export interface AppNotification {
  id: string
  type: NotificationType
  title: string
  body: string
  at: number
  read: boolean
  path: string
}

const now = Date.now()

const initial: AppNotification[] = [
  {
    id: 'n1',
    type: 'streak',
    title: 'Streak saved',
    body: 'You kept your 12-day streak alive. Nice work.',
    at: now - 1000 * 60 * 30,
    read: false,
    path: '/home',
  },
  {
    id: 'n2',
    type: 'mock',
    title: 'New mock available',
    body: 'A fresh Biology mock is ready. 12 questions, 10 minutes.',
    at: now - 1000 * 60 * 60 * 3,
    read: false,
    path: '/mock',
  },
  {
    id: 'n3',
    type: 'squad',
    title: 'Squad challenge',
    body: 'UI Science Squad moved to rank #12. Push for the top 10.',
    at: now - 1000 * 60 * 60 * 8,
    read: false,
    path: '/squad',
  },
  {
    id: 'n4',
    type: 'achievement',
    title: 'Achievement unlocked',
    body: 'You mastered 5 high-yield topics this week.',
    at: now - 1000 * 60 * 60 * 26,
    read: true,
    path: '/profile/scholar',
  },
  {
    id: 'n5',
    type: 'system',
    title: 'Offline pack updated',
    body: 'Biology pack v2027.1 is ready to download.',
    at: now - 1000 * 60 * 60 * 48,
    read: true,
    path: '/settings',
  },
]

interface NotificationState {
  items: AppNotification[]
  markRead: (id: string) => void
  markAllRead: () => void
}

export const useNotificationStore = create<NotificationState>((set) => ({
  items: initial,
  markRead: (id) =>
    set((state) => ({
      items: state.items.map((item) => (item.id === id ? { ...item, read: true } : item)),
    })),
  markAllRead: () =>
    set((state) => ({ items: state.items.map((item) => ({ ...item, read: true })) })),
}))

export const selectUnreadCount = (state: NotificationState) =>
  state.items.filter((item) => !item.read).length
