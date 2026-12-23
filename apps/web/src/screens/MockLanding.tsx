import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Button, Card, PastelHeader, ProgressBar, StatTile } from '../components/ui'
import { BottomSheet, EmptyState, toast } from '../components/primitives'
import { Clock, Flag, TrendingUp } from '../components/icons'
import { mockHistory, newSessionId } from '../data/practice'
import { subjectMastery, subjectMeta, subjectsForCodes } from '../data/subjects'
import { isAuthored } from '../data/syllabus'
import { api, type SessionListItem } from '../lib/api'
import { relativeTime } from '../lib/time'
import { useAuthStore } from '../state/authStore'

export default function MockLanding() {
  const navigate = useNavigate()
  const profile = useAuthStore((state) => state.profile)
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const [statsId, setStatsId] = useState<string | null>(null)
  const [startingCode, setStartingCode] = useState<string | null>(null)

  const sessionsQuery = useQuery({
    queryKey: ['sessions', 'mock'],
    queryFn: () => api.sessions.list('mock'),
    enabled: realUser,
  })

  const activeSubjects = subjectsForCodes(profile.subjects)
  const recentBackend = (sessionsQuery.data ?? []).filter((session) => session.status === 'submitted')
  const recentDemo = mockHistory
  const statsSession = recentBackend.find((session) => session.id === statsId)
  const statsItem = recentDemo.find((item) => item.id === statsId)
  const statsMeta = statsItem ? subjectMeta(statsItem.subject) : undefined

  async function startMock(code: string) {
    if (startingCode) return
    if (!realUser) {
      if (!isAuthored(code)) {
        toast(`${subjectMeta(code)?.name ?? 'This subject'} mocks are coming soon`)
        return
      }
      navigate(`/mock/${newSessionId()}`)
      return
    }
    setStartingCode(code)
    try {
      const session = await api.sessions.create({ kind: 'mock', subjectCodes: [code] })
      navigate(`/mock/${session.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not start this mock')
    } finally {
      setStartingCode(null)
    }
  }

  function sessionSubject(session: SessionListItem): string {
    return session.subjectCodes[0] ?? 'BIO'
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col pb-28 lg:max-w-5xl lg:pb-10">
      <PastelHeader
        title="Mock exam"
        subtitle="Full CBT mocks by subject"
        tone="coral"
      />

      <div className="flex flex-col gap-5 px-5 pt-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:px-8">
        <div className="flex flex-col gap-5">
          <Card>
            <div className="flex items-center gap-2">
              <Flag size={18} className="text-ink-600" aria-hidden="true" />
              <p className="lab">Before you start</p>
            </div>
            <ul className="mt-2 grid gap-1 text-sm font-bold text-ink-600">
              <li>· Four options, no negative marking.</li>
              <li>· Flag questions and return later.</li>
              <li>· Timer starts when you slide.</li>
              <li>· Results are graded and saved on the server.</li>
            </ul>
          </Card>

          <section>
            <div className="mb-2 flex items-end justify-between">
              <h2 className="text-[22px]">Full mocks</h2>
              <span className="lab">{activeSubjects.length} subjects</span>
            </div>
            <div className="grid gap-3">
              {activeSubjects.map((subject) => {
                const authored = isAuthored(subject.code)
                const starting = startingCode === subject.code
                return (
                  <Card key={subject.code}>
                    <div className="flex items-center gap-3">
                      <span
                        className="grid h-11 w-11 flex-none place-items-center rounded-full border-2 border-line text-[16px] font-extrabold"
                        style={{ background: subject.colorVar }}
                        aria-hidden="true"
                      >
                        {subject.initial}
                      </span>
                      <div className="min-w-0 flex-1">
                        <b className="block text-[16px]">{subject.name}</b>
                        <span className="block text-[12px] font-bold text-ink-600">
                          {realUser || authored
                            ? `${subjectMastery(subject.code)}% mastery · timed CBT`
                            : 'Full mocks coming soon'}
                        </span>
                      </div>
                      {!realUser && !authored && (
                        <span className="pk-badge" style={{ background: 'var(--pk-butter-300)' }}>
                          Soon
                        </span>
                      )}
                    </div>
                    <div className="mt-3">
                      <Button
                        block
                        className="h-11 min-w-0 text-[14px]"
                        loading={Boolean(startingCode)}
                        onClick={() => void startMock(subject.code)}
                      >
                        {starting ? 'Starting…' : 'Start full mock'}
                      </Button>
                    </div>
                  </Card>
                )
              })}
            </div>
          </section>
        </div>

        <section>
          <div className="mb-2 flex items-end justify-between">
            <h2 className="text-[22px]">Recent mocks</h2>
            <button type="button" className="lnk" onClick={() => navigate('/mock/history')}>
              History
            </button>
          </div>

          {realUser && sessionsQuery.isLoading && (
            <Card>
              <p className="text-sm font-bold text-ink-600">Loading recent mocks…</p>
            </Card>
          )}

          {realUser && sessionsQuery.isError && (
            <Card>
              <p className="text-sm font-bold text-coral-700">Could not load recent mocks.</p>
              <div className="mt-3">
                <Button block variant="neutral" onClick={() => void sessionsQuery.refetch()}>
                  Try again
                </Button>
              </div>
            </Card>
          )}

          {realUser && !sessionsQuery.isLoading && !sessionsQuery.isError && recentBackend.length === 0 && (
            <Card>
              <EmptyState
                icon={<Clock size={26} aria-hidden="true" />}
                title="No mocks yet"
                description="Start your first full mock to see your score trail here."
                action={
                  <Button
                    onClick={() => {
                      const code = profile.subjects.find((item) => item !== 'ENG') ?? 'BIO'
                      void startMock(code)
                    }}
                  >
                    Start a mock
                  </Button>
                }
              />
            </Card>
          )}

          {realUser && recentBackend.length > 0 && (
            <div className="grid gap-2">
              {recentBackend.slice(0, 5).map((session) => {
                const code = sessionSubject(session)
                const meta = subjectMeta(code)
                return (
                  <div key={session.id} className="out flex items-center gap-3">
                    <span
                      className="pk-badge flex-none"
                      style={{ background: meta?.colorVar ?? 'var(--pk-cream-200)' }}
                    >
                      {meta?.name ?? code}
                    </span>
                    <span className="min-w-0 flex-1 text-[12px] font-bold text-ink-600">
                      {session.submittedAt ? relativeTime(Date.parse(session.submittedAt)) : 'Submitted'}
                    </span>
                    <span className="text-[16px] font-extrabold tabular-nums">
                      {Math.round(session.predicted ?? 0)}
                      <span className="text-[11px] font-bold text-ink-600">/400</span>
                    </span>
                    <button
                      type="button"
                      className="pk-icon-btn h-9 w-9"
                      aria-label={`View statistics for ${meta?.name ?? code} mock`}
                      onClick={() => setStatsId(session.id)}
                    >
                      <TrendingUp size={16} aria-hidden="true" />
                    </button>
                  </div>
                )
              })}
            </div>
          )}

          {!realUser && (
            <div className="grid gap-2">
              {recentDemo.map((item) => {
                const meta = subjectMeta(item.subject)
                return (
                  <div key={item.id} className="out flex items-center gap-3">
                    <span
                      className="pk-badge flex-none"
                      style={{ background: meta?.colorVar ?? 'var(--pk-cream-200)' }}
                    >
                      {meta?.name ?? item.subject}
                    </span>
                    <span className="min-w-0 flex-1 text-[12px] font-bold text-ink-600">{item.date}</span>
                    <span className="text-[16px] font-extrabold tabular-nums">
                      {item.predicted}
                      <span className="text-[11px] font-bold text-ink-600">/100</span>
                    </span>
                    <button
                      type="button"
                      className="pk-icon-btn h-9 w-9"
                      aria-label={`View statistics for ${meta?.name ?? item.subject} mock`}
                      onClick={() => setStatsId(item.id)}
                    >
                      <TrendingUp size={16} aria-hidden="true" />
                    </button>
                  </div>
                )
              })}
            </div>
          )}

          <p className="mt-2 flex items-center gap-1 text-[11px] font-bold text-ink-600">
            <Clock size={13} aria-hidden="true" /> Scores are estimated, not guarantees.
          </p>
        </section>
      </div>

      <BottomSheet
        open={statsId !== null}
        onOpenChange={(open) => !open && setStatsId(null)}
        title="Mock summary"
      >
        {realUser && statsSession && (() => {
          const code = sessionSubject(statsSession)
          const meta = subjectMeta(code)
          return (
            <div className="grid gap-3">
              <div className="flex items-center justify-between">
                <span className="pk-badge" style={{ background: meta?.colorVar ?? 'var(--pk-cream-200)' }}>
                  {meta?.name ?? code}
                </span>
                <span className="text-[12px] font-bold text-ink-600">
                  {statsSession.submittedAt ? relativeTime(Date.parse(statsSession.submittedAt)) : 'Submitted'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <StatTile label="Predicted" value={Math.round(statsSession.predicted ?? 0)} hint="/400" tone="sky" />
                <StatTile
                  label="Percentile"
                  value={statsSession.percentile ?? '—'}
                  hint="vs candidates"
                  tone="lime"
                />
              </div>
              <div>
                <div className="flex items-center justify-between text-sm font-bold">
                  <span>Score</span>
                  <span>{Math.round(statsSession.score ?? 0)}%</span>
                </div>
                <div className="mt-1">
                  <ProgressBar value={statsSession.score ?? 0} label="Mock score" />
                </div>
              </div>
              <Button
                block
                variant="neutral"
                onClick={() => {
                  setStatsId(null)
                  navigate(`/mock/${statsSession.id}/result`)
                }}
              >
                View full result
              </Button>
            </div>
          )
        })()}

        {!realUser && statsItem && (
          <div className="grid gap-3">
            <div className="flex items-center justify-between">
              <span
                className="pk-badge"
                style={{ background: statsMeta?.colorVar ?? 'var(--pk-cream-200)' }}
              >
                {statsMeta?.name ?? statsItem.subject}
              </span>
              <span className="text-[12px] font-bold text-ink-600">{statsItem.date}</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <StatTile label="Score" value={statsItem.predicted} hint="/100" tone="sky" />
              <StatTile
                label="Correct"
                value={`${statsItem.correct}/${statsItem.total}`}
                hint="questions"
                tone="lime"
              />
            </div>
            <div>
              <div className="flex items-center justify-between text-sm font-bold">
                <span>Accuracy</span>
                <span>{Math.round((statsItem.correct / Math.max(1, statsItem.total)) * 100)}%</span>
              </div>
              <div className="mt-1">
                <ProgressBar
                  value={(statsItem.correct / Math.max(1, statsItem.total)) * 100}
                  label="Mock accuracy"
                />
              </div>
            </div>
            <Button
              block
              variant="neutral"
              onClick={() => {
                setStatsId(null)
                navigate('/mock/history')
              }}
            >
              See full history
            </Button>
          </div>
        )}
      </BottomSheet>
    </main>
  )
}
