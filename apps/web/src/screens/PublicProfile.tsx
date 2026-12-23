import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Avatar, Badge, ErrorState, PageHeader, StatCard, toast } from '../components/primitives'
import { Button, Card } from '../components/ui'
import { Medal } from '../components/icons'
import { api, type PublicProfileSummary } from '../lib/api'
import { useAppStore } from '../state/appStore'
import { useAuthStore } from '../state/authStore'
import { slugify } from '../lib/slug'
import { ROUTES } from '../routes'

interface ProfileView {
  name: string
  state: string
  examYear: string
  streak: number
  gems: number
  readiness: number
  subjects: string[]
  badges: Array<{ id: string; title: string; icon?: string | null }>
}

const mockUsers: Record<string, ProfileView> = {
  ada: {
    name: 'Ada Okoye',
    state: 'Lagos',
    examYear: '2027',
    streak: 21,
    gems: 1280,
    readiness: 68,
    subjects: ['ENG', 'BIO', 'CHE', 'PHY'],
    badges: [
      { id: 'a1', title: '21-day streak' },
      { id: 'a2', title: 'Mock master' },
    ],
  },
  tobi: {
    name: 'Tobi Lawal',
    state: 'Oyo',
    examYear: '2027',
    streak: 9,
    gems: 1110,
    readiness: 41,
    subjects: ['ENG', 'BIO', 'MAT', 'ECO'],
    badges: [{ id: 'b1', title: 'First mock' }],
  },
}

export default function PublicProfile() {
  const navigate = useNavigate()
  const { username = '' } = useParams()
  const profile = useAuthStore((state) => state.profile)
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const authenticated = status === 'authenticated'
  const realUser = authenticated && !isDemo
  const coins = useAppStore((state) => state.coins)
  const streak = useAppStore((state) => state.streak)

  const profileQuery = useQuery({
    queryKey: ['profile', username],
    queryFn: () => api.profiles.get(username),
    enabled: !isDemo && Boolean(username),
  })
  const remote = profileQuery.data

  const ownSlug = slugify(profile.name) || 'scholar'
  const isOwn = username === ownSlug || username === 'scholar'

  const person: ProfileView | undefined = isDemo
    ? isOwn
      ? {
          name: profile.name || 'Demo Scholar',
          state: profile.state || 'Nigeria',
          examYear: profile.examYear,
          streak,
          gems: coins,
          readiness: 34,
          subjects: profile.subjects,
          badges: [
            { id: 'd1', title: '7-day streak' },
            { id: 'd2', title: 'First mock' },
          ],
        }
      : mockUsers[username]
    : remote
      ? {
          name: remote.name,
          state: remote.state || 'Nigeria',
          examYear: String(remote.examYear),
          streak: remote.streak,
          gems: remote.gems,
          readiness: Math.round(remote.readiness),
          subjects: remote.subjects,
          badges: remote.achievements.map((item) => ({
            id: item.id,
            title: item.title,
            icon: item.icon,
          })),
        }
      : undefined

  async function share() {
    const url = `${window.location.origin}/profile/${username}`
    const nav = navigator as unknown as {
      share?: (data: { title?: string; text?: string; url?: string }) => Promise<void>
    }
    try {
      if (nav.share) {
        await nav.share({ title: 'PrepKit profile', text: 'See my PrepKit progress.', url })
      } else {
        await navigator.clipboard.writeText(url)
        toast.success('Profile link copied')
      }
      if (realUser) {
        void api.share
          .record({
            artifactType: 'profile',
            channel: nav.share ? 'native' : 'clipboard',
            refCode: username,
          })
          .catch(() => undefined)
      }
    } catch {
      return
    }
  }

  if (!isDemo && profileQuery.isLoading) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-4xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
        <PageHeader title="Profile" backLabel="Home" onBack={() => navigate(ROUTES.home)} />
        <Card>
          <p className="text-sm font-bold text-ink-600">Loading profile…</p>
        </Card>
      </main>
    )
  }

  if (!isDemo && profileQuery.isError) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-4xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
        <PageHeader title="Profile" backLabel="Home" onBack={() => navigate(ROUTES.home)} />
        <Card>
          <ErrorState
            title="Profile not found"
            description={`@${username} does not exist or is unavailable.`}
            onRetry={() => navigate(ROUTES.home)}
          />
        </Card>
      </main>
    )
  }

  if (!person) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-4xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
        <PageHeader title="Profile" backLabel="Home" onBack={() => navigate(ROUTES.home)} />
        <Card className="text-center">
          <h1 className="text-[24px]">Profile not found</h1>
          <p className="mt-1 text-sm text-ink-600">@{username} does not exist.</p>
          <div className="mt-3">
            <Button block onClick={() => navigate(ROUTES.home)}>
              Go home
            </Button>
          </div>
        </Card>
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-5xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <PageHeader
        title="Profile"
        backLabel="Home"
        onBack={() => navigate(ROUTES.home)}
        action={
          <button type="button" className="lnk" onClick={() => void share()}>
            Share
          </button>
        }
      />

      <Card className="text-center">
        <div className="mx-auto">
          <Avatar name={person.name} size={72} />
        </div>
        <h1 className="mt-2 text-[26px]">{person.name}</h1>
        <p className="text-sm text-ink-600">
          {person.state} · JAMB {person.examYear}
        </p>
        <div className="mt-3 flex justify-center gap-2">
          <Badge tone="leaf">{isOwn ? 'You' : 'Scholar'}</Badge>
          <Badge tone="sky">{person.readiness}% readiness</Badge>
        </div>
      </Card>

      <div className="grid grid-cols-3 gap-2">
        <StatCard label="Streak" value={person.streak} hint="days" />
        <StatCard label="Gems" value={person.gems.toLocaleString()} hint="earned" />
        <StatCard label="Readiness" value={`${person.readiness}%`} hint="overall" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <Card>
        <p className="lab">Subjects</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {person.subjects.length === 0 ? (
            <p className="text-sm font-bold text-ink-600">No subjects selected yet.</p>
          ) : (
            person.subjects.map((subject) => <Badge key={subject}>{subject}</Badge>)
          )}
        </div>
      </Card>

      <Card>
        <p className="lab">Achievements</p>
        {person.badges.length === 0 ? (
          <p className="mt-2 text-sm font-bold text-ink-600">
            No achievements unlocked yet. Keep practising to earn them.
          </p>
        ) : (
          <div className="mt-2 grid gap-2">
            {person.badges.map((badge) => (
              <div key={badge.id} className="flex items-center gap-2 text-sm font-bold text-ink-900">
                <span aria-hidden="true">{badge.icon || <Medal size={16} />}</span>
                {badge.title}
              </div>
            ))}
          </div>
        )}
      </Card>
      </div>

      {isOwn ? (
        <Button block onClick={() => navigate(ROUTES.settings)}>
          Settings
        </Button>
      ) : (
        <Button block variant="neutral" onClick={() => navigate(ROUTES.home)}>
          Back home
        </Button>
      )}
    </main>
  )
}
