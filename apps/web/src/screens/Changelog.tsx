import { useNavigate } from 'react-router-dom'
import { Card } from '../components/ui'
import { Badge, PageHeader } from '../components/primitives'
import { useAuthStore } from '../state/authStore'

const entries = [
  {
    version: 'v0.1.0 · S7',
    date: '13 Dec 2026',
    tags: ['Legal', 'Support'],
    items: ['Privacy policy, terms and disclaimer', 'Help center and feedback form', 'Changelog and about page'],
  },
  {
    version: 'v0.1.0 · S6',
    date: '12 Dec 2026',
    tags: ['Account', 'Billing'],
    items: ['All settings subpages', 'Subscription checkout and management', 'Offline packs and premium parent view'],
  },
  {
    version: 'v0.1.0 · S5',
    date: '11 Dec 2026',
    tags: ['Social'],
    items: ['Squads hub, detail, members and settings', 'Scoped leaderboards with podium', 'Achievements and referrals'],
  },
  {
    version: 'v0.1.0 · S4',
    date: '10 Dec 2026',
    tags: ['Learn'],
    items: ['Learn hub and final Repeated Topics page', 'Lessons for every Biology topic', 'Review queue with gem rewards'],
  },
  {
    version: 'v0.1.0 · S3',
    date: '09 Dec 2026',
    tags: ['Practice'],
    items: ['Practice hub', 'Resumable diagnostic', 'Mock simulator, result, review and history'],
  },
]

export default function Changelog() {
  const navigate = useNavigate()
  const status = useAuthStore((state) => state.status)
  const home = status === 'authenticated' ? '/home' : '/welcome'

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 px-5 pb-10 pt-5 lg:max-w-4xl lg:gap-6 lg:px-8">
      <PageHeader
        title="What’s new"
        subtitle="Release notes for PrepKit."
        backLabel="Back"
        onBack={() => navigate(home)}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {entries.map((entry) => (
          <Card key={entry.version}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[18px]">{entry.version}</h2>
              <span className="lab">{entry.date}</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {entry.tags.map((tag) => (
                <Badge key={tag} tone="sky">
                  {tag}
                </Badge>
              ))}
            </div>
            <ul className="mt-3 grid gap-1 text-sm text-ink-600">
              {entry.items.map((item) => (
                <li key={item}>✓ {item}</li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </main>
  )
}
