import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, OptionButton, ProgressBar } from '../components/ui'
import { EmptyState, ErrorState, SkeletonCard, toast } from '../components/primitives'
import { ArrowLeft, CircleCheck, Clock } from '../components/icons'
import { api, type SyncAttemptsResponse } from '../lib/api'
import { useAppStore } from '../state/appStore'

const LETTERS = ['A', 'B', 'C', 'D'] as const

export default function DailyChallenge() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const syncStats = useAppStore((state) => state.syncStats)
  const dailyQuery = useQuery({ queryKey: ['daily'], queryFn: api.daily.get })

  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<SyncAttemptsResponse | null>(null)
  const [submitError, setSubmitError] = useState('')
  const startedAt = useRef(Date.now())
  const durations = useRef<Record<string, number>>({})

  const daily = dailyQuery.data

  async function submit(allAnswers: Record<string, string>) {
    if (!daily) return
    setSubmitting(true)
    setSubmitError('')
    try {
      const response = await api.attempts.sync(
        daily.questions.map((question) => ({
          clientId: `daily:${daily.date}:${question.id}`,
          questionId: question.id,
          chosen: allAnswers[question.id] ?? null,
          ms: durations.current[question.id] ?? 0,
          mode: 'daily' as const,
          answeredAt: new Date().toISOString(),
          sessionRef: `daily:${daily.date}`,
        })),
      )
      syncStats({
        xp: response.profile.xp,
        gems: response.profile.gems,
        streak: response.profile.streak,
      })
      setResult(response)
      void queryClient.invalidateQueries({ queryKey: ['me'] })
      void queryClient.invalidateQueries({ queryKey: ['progress'] })
      void queryClient.invalidateQueries({ queryKey: ['daily'] })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not submit the challenge'
      setSubmitError(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  function next() {
    if (!daily || !selected) return
    const question = daily.questions[index]
    if (!question) return
    durations.current[question.id] = Date.now() - startedAt.current
    const nextAnswers = { ...answers, [question.id]: selected }
    setAnswers(nextAnswers)
    if (index + 1 < daily.questions.length) {
      setIndex(index + 1)
      setSelected(null)
      startedAt.current = Date.now()
      return
    }
    void submit(nextAnswers)
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          className="lnk inline-flex items-center gap-1"
          onClick={() => navigate('/home')}
        >
          <ArrowLeft size={18} aria-hidden="true" />
          Home
        </button>
        <span className="cur" aria-label="Daily challenge">
          <Clock size={15} aria-hidden="true" />
          {daily?.questions.length ?? 0} Qs
        </span>
      </div>

      {dailyQuery.isLoading && <SkeletonCard />}

      {dailyQuery.isError && (
        <Card>
          <ErrorState
            title="Today’s challenge could not load"
            description="Try again in a moment."
            onRetry={() => {
              void dailyQuery.refetch()
            }}
          />
        </Card>
      )}

      {daily && !result && (daily.completed || daily.questions.length === 0) && (
        <Card>
          <EmptyState
            icon={<CircleCheck size={28} aria-hidden="true" />}
            title={daily.completed ? 'Challenge already complete' : 'No challenge ready today'}
            description={
              daily.completed
                ? daily.score === null
                  ? 'Come back tomorrow for a fresh set.'
                  : `You scored ${Math.round(daily.score)}%. Come back tomorrow for a fresh set.`
                : 'Head to Practice to keep your momentum going.'
            }
            action={
              <Button onClick={() => navigate(daily.completed ? '/home' : '/practice')}>
                {daily.completed ? 'Back to dashboard' : 'Open practice'}
              </Button>
            }
          />
        </Card>
      )}

      {result && (
        <Card>
          <EmptyState
            icon={<CircleCheck size={28} aria-hidden="true" />}
            title="Daily challenge complete"
            description={`+${result.xpGained} XP · +${result.gemsGained} gems`}
            action={
              <div className="grid w-full gap-2">
                <Button onClick={() => navigate('/home')}>Back to dashboard</Button>
                <Button variant="neutral" onClick={() => navigate('/practice')}>
                  Keep practising
                </Button>
              </div>
            }
          />
        </Card>
      )}

      {daily && !result && !daily.completed && daily.questions.length > 0 && (() => {
        const question = daily.questions[index]
        if (!question) return null
        const total = daily.questions.length
        return (
          <>
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <h1 className="text-[22px]">Daily challenge</h1>
                <span className="lab">
                  {index + 1}/{total}
                </span>
              </div>
              <ProgressBar value={((index + 1) / total) * 100} label="Daily challenge progress" />
            </div>

            <Card>
              <p className="lab">Question {index + 1} of {total}</p>
              {question.context && (
                <p className="mt-2 text-[13px] font-bold text-ink-600">{question.context}</p>
              )}
              <p className="q mt-2">{question.stem}</p>
              <div className="opts">
                {LETTERS.map((letter) => (
                  <OptionButton
                    key={letter}
                    letter={letter}
                    text={question.options[letter] ?? ''}
                    state={selected === letter ? 'selected' : 'idle'}
                    onClick={() => setSelected(letter)}
                  />
                ))}
              </div>
              {submitError && (
                <p className="mb-2 text-[13px] font-bold text-coral-700" role="alert">
                  {submitError}
                </p>
              )}
              <Button block disabled={!selected} loading={submitting} onClick={next}>
                {submitting
                  ? 'Submitting…'
                  : index + 1 < total
                    ? 'Next question'
                    : 'Submit challenge'}
              </Button>
            </Card>
          </>
        )
      })()}
    </main>
  )
}
