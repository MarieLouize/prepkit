import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BottomSheet } from './primitives'
import { searchIndex } from '../data/searchIndex'
import {
  Bell,
  BookOpen,
  ChevronRight,
  CircleHelp,
  Clock,
  CreditCard,
  RefreshCw,
  ListChecks,
  Map,
  Medal,
  Search as SearchIcon,
  Settings,
  Swords,
  Trophy,
  User,
  UserPlus,
  Users,
  type LucideIcon,
} from './icons'

interface MenuLink {
  label: string
  note: string
  to: string
  Icon: LucideIcon
  tone: string
}

interface MenuGroup {
  title: string
  dot: string
  links: MenuLink[]
}

const groups: MenuGroup[] = [
  {
    title: 'Study',
    dot: 'var(--pk-lime-300)',
    links: [
      { label: 'Repeated Topics', note: 'Topics JAMB asks most often', to: '/marks-map', Icon: Map, tone: 'var(--pk-lime-300)' },
      { label: 'Mock exam', note: 'Full timed CBT mocks', to: '/mock', Icon: Clock, tone: 'var(--pk-coral-300)' },
      { label: 'Paper Rush', note: 'Past exams by year', to: '/papers', Icon: RefreshCw, tone: 'var(--pk-butter-300)' },
      { label: 'Review queue', note: 'Spaced repetition', to: '/review', Icon: ListChecks, tone: 'var(--pk-mint-300)' },
    ],
  },
  {
    title: 'Compete',
    dot: 'var(--pk-coral-300)',
    links: [
      { label: 'Squads', note: 'Study groups', to: '/squads', Icon: Users, tone: 'var(--pk-peach-300)' },
      { label: 'Clash', note: 'Challenge a candidate', to: '/challenge/demo', Icon: Swords, tone: 'var(--pk-lilac-300)' },
      { label: 'Leaderboard', note: 'National, state, school', to: '/leaderboard', Icon: Trophy, tone: 'var(--pk-butter-300)' },
      { label: 'Achievements', note: 'Badges and rewards', to: '/achievements', Icon: Medal, tone: 'var(--pk-coral-300)' },
      { label: 'Invite & earn', note: 'Referral rewards', to: '/referrals', Icon: UserPlus, tone: 'var(--pk-sky-300)' },
    ],
  },
  {
    title: 'Account',
    dot: 'var(--pk-sky-300)',
    links: [
      { label: 'Profile', note: 'Stats and share', to: '/profile', Icon: User, tone: 'var(--pk-sky-300)' },
      { label: 'Notifications', note: 'Updates and nudges', to: '/notifications', Icon: Bell, tone: 'var(--pk-butter-300)' },
      { label: 'Premium', note: 'Plans and billing', to: '/subscription', Icon: CreditCard, tone: 'var(--pk-lilac-300)' },
      { label: 'Settings', note: 'Account and preferences', to: '/settings', Icon: Settings, tone: 'var(--pk-mint-300)' },
      { label: 'Help & about', note: 'FAQ and legal', to: '/help', Icon: CircleHelp, tone: 'var(--pk-peach-300)' },
    ],
  },
]

export default function AppMenu({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  const normalized = query.trim().toLowerCase()
  const results = normalized
    ? searchIndex.filter((entry) =>
        `${entry.label} ${entry.description}`.toLowerCase().includes(normalized),
      )
    : []

  function go(path: string) {
    onOpenChange(false)
    setQuery('')
    navigate(path)
  }

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title="Menu">
      <div className="rounded-jf-md p-2" style={{ background: 'var(--pk-mint-100)' }}>
        <div className="relative">
          <SearchIcon
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-600"
            aria-hidden="true"
          />
          <input
            className="pk-input pl-11"
            placeholder="Search topics, lessons, screens…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search PrepKit"
          />
        </div>
      </div>

      {normalized ? (
        <div className="mt-3 grid gap-2">
          {results.length === 0 ? (
            <p className="px-1 py-6 text-center text-sm font-bold text-ink-600">
              No matches for “{query}”.
            </p>
          ) : (
            results.slice(0, 8).map((entry) => (
              <button
                key={entry.id}
                type="button"
                className="sc"
                onClick={() => go(entry.path)}
              >
                <span
                  className="bd"
                  style={{ background: 'var(--pk-butter-300)' }}
                  aria-hidden="true"
                >
                  {entry.category.charAt(0)}
                </span>
                <span className="t">
                  <b>{entry.label}</b>
                  <span>{entry.description}</span>
                </span>
                <span className="pc">
                  <ChevronRight size={18} aria-hidden="true" />
                </span>
              </button>
            ))
          )}
        </div>
      ) : (
        <div className="mt-3 grid gap-4 pb-1">
          {groups.map((group) => (
            <section key={group.title}>
              <p className="lab mb-1.5 flex items-center gap-1.5">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full border border-line"
                  style={{ background: group.dot }}
                  aria-hidden="true"
                />
                {group.title}
              </p>
              <div className="grid gap-2">
                {group.links.map((link) => (
                  <button
                    key={link.label}
                    type="button"
                    className="sc"
                    onClick={() => go(link.to)}
                  >
                    <span className="bd" style={{ background: link.tone }} aria-hidden="true">
                      <link.Icon size={18} />
                    </span>
                    <span className="t">
                      <b>{link.label}</b>
                      <span>{link.note}</span>
                    </span>
                    <span className="pc">
                      <ChevronRight size={18} aria-hidden="true" />
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ))}
          <button
            type="button"
            className="lnk flex items-center gap-1 self-start"
            onClick={() => go('/search')}
          >
            <BookOpen size={15} aria-hidden="true" /> Browse all screens
          </button>
        </div>
      )}
    </BottomSheet>
  )
}
