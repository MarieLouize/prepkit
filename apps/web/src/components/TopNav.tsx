import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAppStore } from '../state/appStore'
import { selectUnreadCount, useNotificationStore } from '../state/notificationStore'
import { useAuthStore } from '../state/authStore'
import { Bell, Flame, Menu } from './icons'
import { api } from '../lib/api'
import { CoinIcon, XpIcon } from './ui'

const titles: { match: string[]; label: string }[] = [
  { match: ['/learn'], label: 'Learn' },
  { match: ['/mock'], label: 'Mock exam' },
  { match: ['/papers'], label: 'Paper Rush' },
  { match: ['/practice'], label: 'Practice' },
  { match: ['/progress'], label: 'Progress' },
  { match: ['/marks-map'], label: 'Repeated Topics' },
  { match: ['/leaderboard'], label: 'Leaderboard' },
  { match: ['/home'], label: 'Home' },
]

function titleFor(pathname: string): string {
  return titles.find((item) => item.match.some((path) => pathname.startsWith(path)))?.label ?? 'PrepKit'
}

function useEarnBump(value: number): boolean {
  const previous = useRef(value)
  const [bumped, setBumped] = useState(false)

  useEffect(() => {
    const increased = value > previous.current
    previous.current = value
    if (!increased) return
    setBumped(true)
    const id = window.setTimeout(() => setBumped(false), 520)
    return () => window.clearTimeout(id)
  }, [value])

  return bumped
}

export default function TopNav({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const xp = useAppStore((state) => state.gems)
  const coins = useAppStore((state) => state.coins)
  const streak = useAppStore((state) => state.streak)
  const profile = useAuthStore((state) => state.profile)
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const localUnread = useNotificationStore(selectUnreadCount)
  const notificationsQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: api.notifications.list,
    enabled: realUser,
  })
  const unread = realUser ? (notificationsQuery.data?.unreadCount ?? 0) : localUnread
  const xpBumped = useEarnBump(xp)
  const gemsBumped = useEarnBump(coins)

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-cream-200 bg-cream-100/95 px-5 py-2.5 backdrop-blur lg:px-8">
      <div className="min-w-0">
        <p className="text-[10px] font-extrabold uppercase tracking-wide text-ink-600">PrepKit</p>
        <p className="truncate text-[16px] font-extrabold leading-tight text-ink-900">
          {titleFor(pathname)}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5">
          <span
            className={`cur${xpBumped ? ' pk-earn-bump' : ''}`}
            style={{ background: 'var(--pk-mint-100)', height: 32, padding: '0 9px', gap: 4 }}
            aria-label={`${xp} XP`}
          >
            <XpIcon size={15} />
            <b className="tabular-nums">{xp.toLocaleString()}</b>
            <span className="hidden text-[10px] font-extrabold text-ink-600 sm:inline">XP</span>
          </span>
          <span
            className={`cur${gemsBumped ? ' pk-earn-bump' : ''}`}
            style={{ background: 'var(--pk-lilac-300)', height: 32, padding: '0 9px', gap: 4 }}
            aria-label={`${coins} gems`}
            title="Gems"
          >
            <CoinIcon size={15} />
            <b className="tabular-nums">{coins.toLocaleString()}</b>
          </span>
          <span
            className="cur hidden sm:inline-flex"
            style={{ background: 'var(--pk-butter-300)', height: 32, padding: '0 9px', gap: 4 }}
            aria-label={`${streak} day streak`}
          >
            <Flame size={15} aria-hidden="true" />
            <b className="tabular-nums">{streak}</b>
          </span>
        </div>

        <button
          type="button"
          className="pk-icon-btn hidden lg:grid"
          aria-label="Open menu"
          onClick={onOpenMenu}
        >
          <Menu size={19} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="pk-icon-btn"
          aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ''}`}
          onClick={() => navigate('/notifications')}
        >
          <Bell size={19} aria-hidden="true" />
          {unread > 0 && (
            <span
              className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full border border-line"
              style={{ background: 'var(--pk-coral-500)' }}
            />
          )}
        </button>

        <button
          type="button"
          className="av hidden sm:grid"
          style={{ background: 'var(--pk-sub-bio)', width: 40, height: 40 }}
          aria-label="Open profile"
          onClick={() => navigate('/profile')}
        >
          {(profile.name || 'Scholar').slice(0, 1).toUpperCase()}
        </button>
      </div>
    </header>
  )
}
