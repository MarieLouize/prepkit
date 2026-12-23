import { Link, useLocation } from 'react-router-dom'
import { useAuthStore } from '../state/authStore'
import { slugify } from '../lib/slug'
import {
  BookOpen,
  Home,
  ListChecks,
  Map,
  Medal,
  PenLine,
  Settings,
  TrendingUp,
  Users,
  type LucideIcon,
} from './icons'

const primary: { to: string; label: string; Icon: LucideIcon; match: string[] }[] = [
  { to: '/home', label: 'Home', Icon: Home, match: ['/home'] },
  { to: '/learn', label: 'Learn', Icon: BookOpen, match: ['/learn', '/lesson', '/drill'] },
  { to: '/practice', label: 'Practice', Icon: PenLine, match: ['/practice', '/mock', '/review'] },
  { to: '/progress', label: 'Progress', Icon: TrendingUp, match: ['/progress', '/marks-map', '/leaderboard'] },
]

const secondary: { to: string; label: string; Icon: LucideIcon; match: string[] }[] = [
  { to: '/marks-map', label: 'Repeated Topics', Icon: Map, match: ['/marks-map'] },
  { to: '/review', label: 'Review queue', Icon: ListChecks, match: ['/review'] },
  { to: '/squads', label: 'Squads', Icon: Users, match: ['/squads', '/squad', '/challenge', '/referrals'] },
  { to: '/achievements', label: 'Achievements', Icon: Medal, match: ['/achievements'] },
  { to: '/settings', label: 'Settings', Icon: Settings, match: ['/settings', '/subscription', '/parent'] },
]

export default function DesktopSidebar() {
  const { pathname } = useLocation()
  const status = useAuthStore((state) => state.status)
  const profile = useAuthStore((state) => state.profile)

  if (status !== 'authenticated') return null
  const username = slugify(profile.name) || 'scholar'

  function isActive(match: string[]) {
    return match.some((path) => pathname === path || pathname.startsWith(`${path}/`))
  }

  function row(item: (typeof primary)[number]) {
    const active = isActive(item.match)
    return (
      <Link
        key={item.to}
        to={item.to}
        className={`flex items-center gap-3 rounded-full px-3 py-2.5 text-sm font-bold transition-colors ${
          active ? 'bg-ink-900 text-paper-50' : 'text-ink-600 hover:bg-cream-200'
        }`}
        aria-current={active ? 'page' : undefined}
      >
        <item.Icon size={19} aria-hidden="true" />
        {item.label}
      </Link>
    )
  }

  return (
    <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-cream-300 lg:bg-paper-50 lg:px-4 lg:py-6">
      <div className="px-2">
        <span className="text-3xl font-extrabold tracking-tight text-ink-900">prepkit</span>
        <p className="mt-1 text-[11px] font-bold text-ink-600">
          {profile.state || 'Nigeria'} · JAMB {profile.examYear}
        </p>
      </div>

      <nav className="mt-6 flex flex-col gap-1" aria-label="Desktop">
        {primary.map(row)}
      </nav>

      <div className="my-4 h-px bg-cream-200" aria-hidden="true" />
      <nav className="flex flex-col gap-1" aria-label="More">
        {secondary.map(row)}
      </nav>

      <Link
        to={`/profile/${username}`}
        className="mt-auto flex items-center gap-3 rounded-jf-md border-2 border-line bg-cream-100 p-2 shadow-lip"
      >
        <span
          className="pk-avatar flex-none"
          style={{ width: 36, height: 36, background: 'var(--pk-sub-bio)', fontSize: 15 }}
        >
          {(profile.name || 'Scholar').slice(0, 1).toUpperCase()}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold text-ink-900">
            {profile.name || 'Scholar'}
          </span>
          <span className="block text-[11px] font-bold text-ink-600">View profile</span>
        </span>
      </Link>
    </aside>
  )
}
