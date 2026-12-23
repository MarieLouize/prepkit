import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BackLink, Button, Card, StatTile, TrendLine } from '../components/ui'
import { EmptyState } from '../components/primitives'
import { mockHistory } from '../data/practice'
import { subjectMeta } from '../data/subjects'
import { api } from '../lib/api'
import { relativeTime } from '../lib/time'
import { useAuthStore } from '../state/authStore'

export default function MockHistory() {
  const navigate = useNavigate()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const sessionsQuery = useQuery({
    queryKey: ['sessions', 'mock'],
    queryFn: () => api.sessions.list('mock'),
    enabled: realUser,
  })

  const backendRows = (sessionsQuery.data ?? [])
    .filter((session) => session.status === 'submitted')
    .map((session) => ({
      id: session.id,
      subject: session.subjectCodes[0] ?? 'BIO',
      date: session.submittedAt ? relativeTime(Date.parse(session.submittedAt)) : 'Submitted',
      predicted: Math.round(session.predicted ?? 0),
      score: Math.round(session.score ?? 0),
    }))
    .reverse()

  const demoRows = mockHistory.map((item) => ({
    id: item.id,
    subject: item.subject,
    date: item.date,
    predicted: item.predicted,
    score: item.predicted,
  }))

  const rows = realUser ? backendRows : demoRows
  const average = Math.round(
    rows.reduce((sum, item) => sum + item.score, 0) / Math.max(1, rows.length),
  )
  const best = rows.length > 0 ? Math.max(...rows.map((item) => item.score)) : 0
  const chronological = rows
  const trendPoints = chronological.map((item) => item.score / 100)

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-4xl lg:px-8">
      <BackLink label="Mock exam" onClick={() => navigate('/mock')} />

      <div>
        <p className="lab">Mock history</p>
        <h1 className="mt-1 text-[28px]">Your score trail</h1>
        <p className="mt-1 text-sm font-bold text-ink-600">
          Track how your predicted score is moving.
        </p>
      </div>

      {realUser && sessionsQuery.isLoading && (
        <Card>
          <p className="text-sm font-bold text-ink-600">Loading your mocks…</p>
        </Card>
      )}

      {realUser && sessionsQuery.isError && (
        <Card>
          <p className="text-sm font-bold text-coral-700">Could not load your mock history.</p>
          <div className="mt-3">
            <Button block variant="neutral" onClick={() => void sessionsQuery.refetch()}>
              Try again
            </Button>
          </div>
        </Card>
      )}

      {realUser && !sessionsQuery.isLoading && !sessionsQuery.isError && rows.length === 0 ? (
        <Card>
          <EmptyState
            title="No mocks yet"
            description="Start your first full mock to begin your score trail."
            action={<Button onClick={() => navigate('/mock')}>Start a mock</Button>}
          />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3">
            <StatTile label="Average" value={average} hint="%" tone="sky" />
            <StatTile label="Best" value={best} hint="%" tone="lime" />
            <StatTile label="Mocks" value={rows.length} hint="taken" tone="butter" />
          </div>

          {rows.length > 0 && (
            <Card>
              <p className="lab">Score trend</p>
              <TrendLine
                points={trendPoints.length > 1 ? trendPoints : [0, ...trendPoints]}
                tone="rgb(var(--rgb-mint-300) / 0.5)"
                height={110}
              />
            </Card>
          )}

          <section className="grid gap-2">
            <h2 className="text-[22px]">All mocks</h2>
            {rows
              .slice()
              .reverse()
              .map((item) => {
                const meta = subjectMeta(item.subject)
                const content = (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="pk-badge"
                        style={{ background: meta?.colorVar ?? 'var(--pk-cream-200)' }}
                      >
                        {meta?.name ?? item.subject}
                      </span>
                      <span className="text-[12px] font-bold text-ink-600">{item.date}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[20px] font-extrabold text-ink-900">{item.predicted}</span>
                    </div>
                  </div>
                )
                return realUser ? (
                  <button
                    key={item.id}
                    type="button"
                    className="out text-left"
                    onClick={() => navigate(`/mock/${item.id}/result`)}
                  >
                    {content}
                  </button>
                ) : (
                  <div key={item.id} className="out">
                    {content}
                  </div>
                )
              })}
          </section>
        </>
      )}

      <Button block onClick={() => navigate('/mock')}>
        Start a new mock
      </Button>
    </main>
  )
}
