import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card } from '../components/ui'
import { ConfirmDialog, ErrorState, SkeletonCard } from '../components/primitives'
import { biologyDiagnostic } from '../data/biology-diagnostic'
import { clearDiagnosticSession } from '../data/practice'
import { api } from '../lib/api'
import { useAppStore } from '../state/appStore'
import { useAuthStore } from '../state/authStore'
import SessionRunner from '../components/SessionRunner'
import Diagnostic from './Diagnostic'

export default function DiagnosticSession() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { sessionId = 'demo' } = useParams()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const coins = useAppStore((state) => state.coins)
  const addXp = useAppStore((state) => state.addXp)
  const addCoins = useAppStore((state) => state.addCoins)
  const setDiagAnswers = useAppStore((state) => state.setDiagAnswers)
  const [exitOpen, setExitOpen] = useState(false)

  const sessionQuery = useQuery({
    queryKey: ['session', sessionId],
    queryFn: () => api.sessions.get(sessionId),
    enabled: realUser && Boolean(sessionId),
  })

  async function submitBackend(answers: Array<{ questionId: string; chosen?: string | null; ms?: number }>) {
    const result = await api.sessions.submit(sessionId, answers)
    if (result.rewards.xpGained > 0) addXp(result.rewards.xpGained)
    if (result.rewards.gemsGained > 0) addCoins(result.rewards.gemsGained)
    queryClient.setQueryData(['session', sessionId], (old: unknown) => {
      if (!old || typeof old !== 'object') return old
      return { ...(old as Record<string, unknown>), status: 'submitted', result }
    })
    void queryClient.invalidateQueries({ queryKey: ['sessions'] })
    void queryClient.invalidateQueries({ queryKey: ['me'] })
    void queryClient.invalidateQueries({ queryKey: ['progress'] })
    navigate(`/practice/result/${sessionId}`, { replace: true })
  }

  if (realUser) {
    if (sessionQuery.isLoading) {
      return (
        <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
          <SkeletonCard />
          <SkeletonCard />
        </main>
      )
    }
    if (sessionQuery.isError || !sessionQuery.data) {
      return (
        <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
          <Card>
            <ErrorState
              title="Could not load this diagnostic"
              description="The session may have expired or already been submitted."
              onRetry={() => void sessionQuery.refetch()}
            />
            <Button block variant="neutral" onClick={() => navigate('/practice/diagnostic')}>
              Back to diagnostic
            </Button>
          </Card>
        </main>
      )
    }
    const session = sessionQuery.data
    if (session.status === 'submitted') {
      return <Navigate to={`/practice/result/${sessionId}`} replace />
    }
    if (!session.questions || session.questions.length === 0) {
      return (
        <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
          <Card>
            <ErrorState
              title="No questions in this diagnostic"
              description="Start a new diagnostic to try again."
              onRetry={() => navigate('/practice/diagnostic')}
            />
          </Card>
        </main>
      )
    }
    return (
      <SessionRunner
        title="Diagnostic"
        questions={session.questions}
        onExit={() => navigate('/practice')}
        onSubmit={submitBackend}
      />
    )
  }

  return (
    <>
      <Diagnostic
        questions={biologyDiagnostic}
        coins={coins}
        storageKey={`prepkit-diag-${sessionId}`}
        onCorrect={() => addXp(30)}
        onCancel={() => setExitOpen(true)}
        onComplete={(answers) => {
          clearDiagnosticSession()
          setDiagAnswers(answers)
          navigate(`/practice/result/${sessionId}`, { replace: true })
        }}
      />
      <ConfirmDialog
        open={exitOpen}
        onOpenChange={setExitOpen}
        title="Leave the diagnostic?"
        description="Your progress is saved on this device. You can resume later."
        confirmLabel="Leave"
        cancelLabel="Keep going"
        destructive
        onConfirm={() => navigate(status === 'authenticated' ? '/practice' : '/welcome')}
      />
    </>
  )
}
