import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Button, Card } from '../components/ui'
import { PageHeader, toast } from '../components/primitives'
import { ClipboardList, Clock, Target } from '../components/icons'
import { biologyDiagnostic } from '../data/biology-diagnostic'
import {
  activeDiagnosticSession,
  clearDiagnosticSession,
  startDiagnosticSession,
} from '../data/practice'
import { scoreDiagnostic } from '../lib/score'
import { api } from '../lib/api'
import { useAppStore } from '../state/appStore'
import { useAuthStore } from '../state/authStore'

export default function DiagnosticIntro() {
  const navigate = useNavigate()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const profile = useAuthStore((state) => state.profile)
  const answers = useAppStore((state) => state.diagAnswers)
  const resetDiagnostic = useAppStore((state) => state.resetDiagnostic)
  const realUser = status === 'authenticated' && !isDemo
  const [starting, setStarting] = useState(false)

  const sessionsQuery = useQuery({
    queryKey: ['sessions', 'diagnostic'],
    queryFn: () => api.sessions.list('diagnostic'),
    enabled: realUser,
  })

  const hasResult = Object.keys(answers).length > 0
  const localResult = useMemo(
    () => (hasResult ? scoreDiagnostic(biologyDiagnostic, answers) : null),
    [answers, hasResult],
  )
  const localActiveSession = activeDiagnosticSession()

  const backendSessions = sessionsQuery.data ?? []
  const backendActive = backendSessions.find((session) => session.status === 'active')
  const backendLatest = backendSessions.find((session) => session.status === 'submitted')

  function start() {
    resetDiagnostic()
    navigate(`/practice/diagnostic/${startDiagnosticSession()}`)
  }

  function resume() {
    if (localActiveSession) navigate(`/practice/diagnostic/${localActiveSession}`)
  }

  function restart() {
    clearDiagnosticSession()
    start()
  }

  async function startBackend() {
    if (starting) return
    setStarting(true)
    try {
      const subject = profile.subjects.find((code) => code !== 'ENG') ?? 'BIO'
      const session = await api.sessions.create({ kind: 'diagnostic', subjectCodes: [subject] })
      navigate(`/practice/diagnostic/${session.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not start the diagnostic')
    } finally {
      setStarting(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-3xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <PageHeader
        title="Biology diagnostic"
        subtitle="Find your starting point in about 8 minutes."
        backLabel={status === 'authenticated' ? 'Practice' : 'Welcome'}
        onBack={() => navigate(status === 'authenticated' ? '/practice' : '/welcome')}
      />

      <Card>
        <div className="flex items-center gap-3">
          <div className="blobart" aria-hidden="true">
            <ClipboardList size={34} className="text-ink-900" />
          </div>
          <div>
            <p className="lab">{biologyDiagnostic.length} questions</p>
            <h2 className="text-[22px]">Untimed, instant feedback</h2>
          </div>
        </div>
        <ul className="mt-3 grid gap-1 text-sm text-ink-600">
          <li>✓ Estimated JAMB score and percentile</li>
          <li>✓ Topic breakdown and weak spots</li>
          <li>✓ An explanation after every answer</li>
        </ul>
      </Card>

      <Card>
        <div className="flex items-center gap-2">
          <Clock size={18} className="text-ink-600" aria-hidden="true" />
          <p className="lab">How it works</p>
        </div>
        <p className="mt-2 text-sm text-ink-600">
          Answer honestly. Most students finish in about 8 minutes. You can leave and resume later
          on this device — your progress is saved automatically.
        </p>
      </Card>

      {realUser ? (
        <>
          {sessionsQuery.isLoading && (
            <Card>
              <p className="text-sm font-bold text-ink-600">Loading your diagnostic history…</p>
            </Card>
          )}
          {sessionsQuery.isError && (
            <Card>
              <p className="text-sm font-bold text-coral-700">
                Could not load your diagnostic history.
              </p>
              <div className="mt-3">
                <Button block variant="neutral" onClick={() => void sessionsQuery.refetch()}>
                  Try again
                </Button>
              </div>
            </Card>
          )}
          {backendLatest && (
            <Card>
              <div className="flex items-center justify-between">
                <span className="lab">Last result</span>
                {backendLatest.percentile !== null && (
                  <span className="cur">Top {Math.max(1, 100 - backendLatest.percentile)}%</span>
                )}
              </div>
              <h3 className="mt-1 text-[18px]">
                You scored {backendLatest.predicted === null ? '—' : Math.round(backendLatest.predicted)}/100
              </h3>
              {backendLatest.submittedAt && (
                <p className="text-sm text-ink-600">
                  Submitted {new Date(backendLatest.submittedAt).toLocaleDateString()}
                </p>
              )}
              <div className="mt-3">
                <Button
                  block
                  variant="neutral"
                  onClick={() => navigate(`/practice/result/${backendLatest.id}`)}
                >
                  View last result
                </Button>
              </div>
            </Card>
          )}
          {backendActive ? (
            <Card>
              <p className="lab">In progress</p>
              <h3 className="mt-1 text-[18px]">Pick up where you left off</h3>
              <p className="mt-1 text-sm text-ink-600">
                Your answers are saved on the server until you submit.
              </p>
              <div className="mt-3 grid gap-2">
                <Button
                  block
                  onClick={() => navigate(`/practice/diagnostic/${backendActive.id}`)}
                >
                  Resume diagnostic
                </Button>
                <Button block variant="neutral" loading={starting} onClick={startBackend}>
                  {starting ? 'Starting…' : 'Start a fresh diagnostic'}
                </Button>
              </div>
            </Card>
          ) : (
            <Button block onClick={startBackend} loading={starting}>
              <Target size={18} aria-hidden="true" />
              {starting ? 'Starting…' : 'Start diagnostic'}
            </Button>
          )}
        </>
      ) : (
        <>
          {localResult && (
            <Card>
              <div className="flex items-center justify-between">
                <span className="lab">Last result</span>
                <span className="cur">Top {localResult.topPercent}%</span>
              </div>
              <h3 className="mt-1 text-[18px]">You scored {localResult.predicted}/100</h3>
              <p className="text-sm text-ink-600">
                {localResult.correct} of {localResult.total} correct
              </p>
              <div className="mt-3">
                <Button block variant="neutral" onClick={() => navigate('/practice/result')}>
                  View last result
                </Button>
              </div>
            </Card>
          )}

          {localActiveSession ? (
            <Card>
              <p className="lab">In progress</p>
              <h3 className="mt-1 text-[18px]">Pick up where you left off</h3>
              <p className="mt-1 text-sm text-ink-600">
                Your answers are saved on this device.
              </p>
              <div className="mt-3 grid gap-2">
                <Button block onClick={resume}>
                  Resume diagnostic
                </Button>
                <Button block variant="neutral" onClick={restart}>
                  Start over
                </Button>
              </div>
            </Card>
          ) : (
            <Button block onClick={start}>
              <Target size={18} aria-hidden="true" />
              Start diagnostic
            </Button>
          )}
        </>
      )}
    </main>
  )
}
