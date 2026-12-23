import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Card } from '../components/ui'
import {
  EmptyState,
  ErrorState,
  PageHeader,
  SegmentedControl,
  toast,
} from '../components/primitives'
import {
  Bell,
  Check,
  ClipboardList,
  Flame,
  Trophy,
  Users,
  type LucideIcon,
} from '../components/icons'
import { relativeTime } from '../lib/time'
import {
  selectUnreadCount,
  useNotificationStore,
  type NotificationType,
} from '../state/notificationStore'
import { api, type NotificationItem } from '../lib/api'
import { useAuthStore } from '../state/authStore'

const icons: Record<NotificationType, LucideIcon> = {
  streak: Flame,
  mock: ClipboardList,
  squad: Users,
  achievement: Trophy,
  system: Bell,
}

function pathForKind(kind: string): string {
  if (kind === 'mock') return '/mock'
  if (kind === 'squad') return '/squads'
  if (kind === 'achievement') return '/achievements'
  if (kind === 'streak') return '/progress'
  return '/notifications'
}

export default function Notifications() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const localItems = useNotificationStore((state) => state.items)
  const localMarkRead = useNotificationStore((state) => state.markRead)
  const localMarkAllRead = useNotificationStore((state) => state.markAllRead)
  const localUnread = useNotificationStore(selectUnreadCount)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  const notificationsQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: api.notifications.list,
    enabled: realUser,
  })

  const items = useMemo(() => {
    if (!realUser) return localItems
    return (notificationsQuery.data?.items ?? []).map((item: NotificationItem) => ({
      id: item.id,
      type: (['streak', 'mock', 'squad', 'system', 'achievement'].includes(item.kind)
        ? item.kind
        : 'system') as NotificationType,
      title: item.title,
      body: item.body,
      at: Date.parse(item.createdAt),
      read: Boolean(item.readAt),
      path: typeof item.data?.path === 'string' ? item.data.path : pathForKind(item.kind),
    }))
  }, [localItems, notificationsQuery.data, realUser])

  const unread = realUser ? (notificationsQuery.data?.unreadCount ?? 0) : localUnread
  const visible = filter === 'unread' ? items.filter((item) => !item.read) : items

  async function open(id: string, path: string) {
    if (realUser) {
      try {
        await api.notifications.markRead(id)
        void queryClient.invalidateQueries({ queryKey: ['notifications'] })
      } catch {
        // Navigation still works if the mark-read call fails.
      }
    } else {
      localMarkRead(id)
    }
    navigate(path)
  }

  async function markAll() {
    if (realUser) {
      try {
        await api.notifications.markAllRead()
        void queryClient.invalidateQueries({ queryKey: ['notifications'] })
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Could not mark notifications read')
      }
    } else {
      localMarkAllRead()
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-4xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <PageHeader
        title="Notifications"
        subtitle={unread > 0 ? `${unread} unread` : 'All caught up'}
        backLabel="Home"
        onBack={() => navigate('/home')}
        action={
          unread > 0 ? (
            <button type="button" className="lnk" onClick={() => void markAll()}>
              Mark all read
            </button>
          ) : undefined
        }
      />

      <SegmentedControl
        label="Filter notifications"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'All' },
          { value: 'unread', label: 'Unread' },
        ]}
      />

      {realUser && notificationsQuery.isLoading && (
        <Card>
          <p className="text-sm font-bold text-ink-600">Loading notifications…</p>
        </Card>
      )}

      {realUser && notificationsQuery.isError ? (
        <Card>
          <ErrorState
            title="Could not load notifications"
            description="Check your connection and try again."
            onRetry={() => void notificationsQuery.refetch()}
          />
        </Card>
      ) : realUser && notificationsQuery.isLoading ? null : visible.length === 0 ? (
        <EmptyState
          icon={<Check size={26} aria-hidden="true" />}
          title="All caught up"
          description="No new notifications. We will ping you when something matters."
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2 lg:items-start">
          {visible.map((item) => {
            const Icon = icons[item.type]
            return (
              <button
                key={item.id}
                type="button"
                className="sc"
                style={{ background: item.read ? 'var(--pk-paper-50)' : 'var(--pk-mint-100)' }}
                onClick={() => void open(item.id, item.path)}
              >
                <span
                  className="bd"
                  style={{ background: item.read ? 'var(--pk-paper-50)' : 'var(--pk-mint-300)' }}
                  aria-hidden="true"
                >
                  <Icon size={18} />
                </span>
                <span className="t">
                  <b>{item.title}</b>
                  <span>{item.body}</span>
                  <span className="mt-1 block text-[11px] font-bold text-ink-600">
                    {relativeTime(item.at)}
                  </span>
                </span>
                {!item.read && (
                  <span
                    className="h-2.5 w-2.5 flex-none rounded-full bg-coral-500"
                    aria-label="Unread"
                  />
                )}
              </button>
            )
          })}
        </div>
      )}
    </main>
  )
}
