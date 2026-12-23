import { useNavigate } from 'react-router-dom'
import { Badge, toast } from '../components/primitives'
import {
  Bell,
  BookOpen,
  ChevronRight,
  CircleHelp,
  CreditCard,
  Download,
  GraduationCap,
  Info,
  LogOut,
  Medal,
  Settings as SettingsIcon,
  Shield,
  Smartphone,
  Trophy,
  User,
  UserPlus,
  Users,
  type LucideIcon,
} from '../components/icons'
import { Button, PastelHeader } from '../components/ui'
import { useAuthStore } from '../state/authStore'
import { useSettingsStore } from '../state/settingsStore'
import { slugify } from '../lib/slug'
import { signOut as signOutSupabase } from '../lib/auth'
import { ROUTES } from '../routes'

interface SettingsItem {
  icon: LucideIcon
  title: string
  note: string
  path?: string
  soon?: boolean
  dev?: boolean
}

interface SettingsGroup {
  title: string
  emoji: string
  items: SettingsItem[]
}

const TILE_TONES = [
  'var(--pk-mint-300)',
  'var(--pk-sky-300)',
  'var(--pk-butter-300)',
  'var(--pk-lilac-300)',
  'var(--pk-peach-300)',
  'var(--pk-lime-300)',
  'var(--pk-coral-300)',
]

export default function Settings() {
  const navigate = useNavigate()
  const profile = useAuthStore((state) => state.profile)
  const logout = useAuthStore((state) => state.logout)
  const isDemo = useAuthStore((state) => state.isDemo)
  const plan = useSettingsStore((state) => state.plan)
  const premium = plan !== 'free'
  const username = slugify(profile.name) || 'scholar'

  const groups: SettingsGroup[] = [
    {
      title: 'Account',
      emoji: '🪪',
      items: [
        { icon: User, title: 'Profile', note: 'Public profile and stats', path: `/profile/${username}` },
        { icon: SettingsIcon, title: 'Account settings', note: 'Name, exam year, state', path: ROUTES.settingsAccount },
        { icon: BookOpen, title: 'Study plan', note: 'Subjects, target score, daily goal', path: ROUTES.settingsStudy },
        { icon: Bell, title: 'Notifications', note: 'Reminders and quiet hours', path: ROUTES.settingsNotifications },
        { icon: Users, title: 'Squads', note: 'Study groups', path: ROUTES.squad },
        { icon: GraduationCap, title: 'Institutions', note: 'Schools and learning centres', path: '/institutions' },
        { icon: Shield, title: 'Admin', note: 'Reports, metrics, fraud flags', path: '/admin', dev: true },
        { icon: Trophy, title: 'Leaderboard', note: 'National and squad', path: ROUTES.leaderboard },
        { icon: Medal, title: 'Achievements', note: 'Badges and rewards', path: ROUTES.achievements },
        { icon: UserPlus, title: 'Invite & earn', note: 'Referral link and rewards', path: ROUTES.referrals },
        { icon: Users, title: 'Parent view', note: 'Premium progress report', path: ROUTES.parent },
      ],
    },
    {
      title: 'Preferences',
      emoji: '🎛️',
      items: [
        { icon: Shield, title: 'Privacy & data', note: 'Visibility, analytics, export', path: ROUTES.settingsPrivacy },
        { icon: Smartphone, title: 'Appearance & data', note: 'Data saver, reduced motion', path: ROUTES.settingsAppearance },
        { icon: Download, title: 'Offline packs', note: 'Biology and English downloads', path: ROUTES.settingsOffline },
      ],
    },
    {
      title: 'Billing',
      emoji: '💳',
      items: [
        { icon: CreditCard, title: 'Subscription', note: 'Manage your plan', path: ROUTES.settingsSubscription },
        { icon: CreditCard, title: 'Plans & checkout', note: 'Upgrade PrepKit', path: ROUTES.subscription },
      ],
    },
    {
      title: 'Support',
      emoji: '💬',
      items: [
        { icon: CircleHelp, title: 'Help & support', note: 'FAQ, contact, report a bug', path: ROUTES.settingsHelp },
        { icon: Info, title: 'About PrepKit', note: 'Version and legal', path: ROUTES.settingsAbout },
        { icon: BookOpen, title: 'Screens & components', note: 'Dev preview', path: ROUTES.gallery, dev: true },
      ],
    },
    {
      title: 'Session',
      emoji: '🚪',
      items: [
        { icon: LogOut, title: 'Sign out & data', note: 'Session, local data, delete account', path: ROUTES.settingsDanger },
      ],
    },
  ]

  function handle(item: SettingsItem) {
    if (item.soon) {
      toast('Coming in a later section')
      return
    }
    if (item.path) navigate(item.path)
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col pb-10 lg:max-w-6xl lg:px-8">
      <PastelHeader
        compact
        title="Settings"
        subtitle="Account, study & app preferences"
        tone="mint"
      />

      <div className="flex flex-col gap-5 px-5 pt-3 lg:px-8">
        {/* Profile summary */}
        <button
          type="button"
          className="flex items-center gap-3 rounded-jf-lg bg-paper-50 p-4 text-left"
          style={{ boxShadow: 'var(--pk-soft)' }}
          onClick={() => navigate(`/profile/${username}`)}
        >
          <span
            className="grid h-12 w-12 flex-none place-items-center rounded-full border-2 border-line text-[20px] font-extrabold"
            style={{ background: 'var(--pk-mint-300)' }}
            aria-hidden="true"
          >
            {(profile.name || 'Scholar').slice(0, 1).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1">
            <b className="block truncate text-[16px]">{profile.name || 'Scholar'}</b>
            <span className="block text-[12px] font-bold text-ink-600">
              {profile.state || 'Nigeria'} · JAMB {profile.examYear}
            </span>
          </span>
          <span className="flex flex-none flex-col items-end gap-1">
            <span
              className="pk-badge"
              style={{ background: premium ? 'var(--pk-butter-300)' : 'var(--pk-cream-200)' }}
            >
              {premium ? '👑 Premium' : 'Free plan'}
            </span>
            <ChevronRight size={16} aria-hidden="true" />
          </span>
        </button>

        <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
          {groups.map((group, groupIndex) => (
            <section key={group.title} className="grid gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[16px]" aria-hidden="true">
                  {group.emoji}
                </span>
                <h2 className="text-[17px] font-extrabold">{group.title}</h2>
                <span className="lab ml-auto">{group.items.length}</span>
              </div>
              {group.items.map((item, itemIndex) => {
                const Icon = item.icon
                const tone = TILE_TONES[(groupIndex * 2 + itemIndex) % TILE_TONES.length]
                return (
                  <button
                    key={item.title}
                    type="button"
                    className="sc"
                    onClick={() => handle(item)}
                  >
                    <span
                      className="bd"
                      style={{ background: tone }}
                      aria-hidden="true"
                    >
                      <Icon size={18} />
                    </span>
                    <span className="t">
                      <b>{item.title}</b>
                      <span>{item.note}</span>
                    </span>
                    <span className="pc">
                      {item.soon ? (
                        <Badge>Soon</Badge>
                      ) : item.dev ? (
                        <Badge tone="sky">Dev</Badge>
                      ) : (
                        <ChevronRight size={18} aria-hidden="true" />
                      )}
                    </span>
                  </button>
                )
              })}
            </section>
          ))}
        </div>

        <Button
          block
          variant="neutral"
          onClick={() => {
            if (!isDemo) {
              void signOutSupabase().catch(() => undefined)
            }
            logout()
            navigate(ROUTES.welcome)
          }}
        >
          <LogOut size={18} aria-hidden="true" />
          Sign out
        </Button>

        <p className="text-center text-[11px] font-bold text-ink-600">
          PrepKit · Not affiliated with JAMB, WAEC or NECO.
        </p>
      </div>
    </main>
  )
}
