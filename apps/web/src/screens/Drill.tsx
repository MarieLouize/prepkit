import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { OptionKey } from '@prepkit/shared'
import type { DiagnosticQuestion } from '../data/biology-diagnostic'
import { toast } from '../components/primitives'
import { api } from '../lib/api'
import { useAppStore } from '../state/appStore'
import { useAuthStore } from '../state/authStore'
import {
  BackLink,
  Button,
  Card,
  OptionButton,
  ProgressBar,
  Sticker,
  SubjectTag,
  XpIcon,
  type OptionState,
} from '../components/ui'

const LETTERS: OptionKey[] = ['A', 'B', 'C', 'D']

export default function Drill({
  topic,
  questions,
  onDone,
  onBack,
  mode = 'drill',
}: {
  topic: string
  questions: DiagnosticQuestion[]
  onDone: () => void
  onBack: () => void
  mode?: 'drill' | 'quiz' | 'paper'
}) {
  const queryClient = useQueryClient()
  const addXp = useAppStore((state) => state.addXp)
  const addCoins = useAppStore((state) => state.addCoins)
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<OptionKey | null>(null)
  const [checked, setChecked] = useState(false)
  const [correct, setCorrect] = useState(0)
  const [finished, setFinished] = useState(false)
  const [attempts, setAttempts] = useState<Array<{ questionId: string; chosen: OptionKey }>>([])
  const [attemptKey, setAttemptKey] = useState(
    () => `drill-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
  )
  const [submitting, setSubmitting] = useState(false)
  const [xpEarned, setXpEarned] = useState(0)

  const current = questions[index]
  const noun = mode === 'quiz' ? 'Quiz' : mode === 'paper' ? 'Paper' : 'Drill'

  function reset() {
    setIndex(0)
    setSelected(null)
    setChecked(false)
    setCorrect(0)
    setFinished(false)
    setAttempts([])
    setXpEarned(0)
    setAttemptKey(`drill-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`)
  }

  if (finished) {
    const pct = Math.round((correct / Math.max(1, questions.length)) * 100)
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
        <Card className="relative text-center" style={{ background: 'var(--pk-sky-300)' }}>
          <div className="blobart mx-auto" style={{ background: 'var(--pk-paper-50)' }} aria-hidden="true">
            🎯
          </div>
          <h1 className="mt-2 text-[28px]">{noun} complete</h1>
          <p className="mt-1 font-bold text-ink-900/70">
            {correct} of {questions.length} correct on {topic}.
          </p>
          <div className="mt-3">
            <ProgressBar value={pct} label={`${noun} score`} />
          </div>
          <p className="mt-2 text-[13px] font-extrabold">
            {pct >= 80 ? 'Mastery updated — strong work.' : 'Mastery updated — review the misses.'}
          </p>
          {realUser && xpEarned > 0 && (
            <p className="mt-1 text-[12px] font-bold text-ink-900/70">+{xpEarned} XP synced</p>
          )}
          <Sticker tone="lime" width={88} rotate={-8} className="absolute -right-2 -top-3">
            {pct}%
          </Sticker>
        </Card>
        <div className="pair">
          <Button variant="neutral" onClick={reset}>
            Try again
          </Button>
          <Button onClick={onDone}>Back to path</Button>
        </div>
      </main>
    )
  }

  if (!current) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
        <BackLink label={mode === 'paper' ? 'Papers' : mode === 'quiz' ? 'Topic' : 'Path'} onClick={onBack} />
        <Card>
          <h2 className="text-[22px]">No questions yet</h2>
          <p className="mt-1 text-sm font-bold text-ink-600">This {noun.toLowerCase()} has not been authored yet.</p>
        </Card>
      </main>
    )
  }

  const question: DiagnosticQuestion = current
  const isCorrect = checked && selected === question.answer
  const progress = ((index + (checked ? 1 : 0)) / questions.length) * 100

  function stateFor(key: OptionKey): OptionState {
    if (!checked) return selected === key ? 'selected' : 'idle'
    if (key === question.answer) return 'correct'
    if (key === selected) return 'wrong'
    return 'idle'
  }

  function handleCheck() {
    if (!selected || checked) return
    setChecked(true)
    if (selected === question.answer) setCorrect((value) => value + 1)
    setAttempts((prev) => [...prev, { questionId: question.id, chosen: selected }])
  }

  async function handleNext() {
    if (index + 1 < questions.length) {
      setIndex(index + 1)
      setSelected(null)
      setChecked(false)
      return
    }
    if (realUser && attempts.length > 0) {
      setSubmitting(true)
      try {
        const response = await api.attempts.sync(
          attempts.map((attempt) => ({
            clientId: `${attemptKey}:${attempt.questionId}`,
            questionId: attempt.questionId,
            chosen: attempt.chosen,
            mode: mode === 'paper' ? ('mock' as const) : ('drill' as const),
            answeredAt: new Date().toISOString(),
          })),
        )
        setXpEarned(response.xpGained)
        if (response.xpGained > 0) addXp(response.xpGained)
        if (response.gemsGained > 0) addCoins(response.gemsGained)
        void queryClient.invalidateQueries({ queryKey: ['me'] })
        void queryClient.invalidateQueries({ queryKey: ['progress'] })
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Could not sync your answers')
      } finally {
        setSubmitting(false)
      }
    }
    setFinished(true)
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
      <BackLink label={mode === 'paper' ? 'Papers' : mode === 'quiz' ? 'Topic' : 'Path'} onClick={onBack} />

      <div className="qn">
        <SubjectTag>{topic}</SubjectTag>
        <span className="lab">
          Question {index + 1} of {questions.length}
        </span>
      </div>
      <ProgressBar value={progress} label={`${noun} progress`} />

      <Card>
        <p className="q">{question.stem}</p>
        <div className="opts">
          {LETTERS.map((key) => (
            <OptionButton
              key={key}
              letter={key}
              text={question.options[key]}
              state={stateFor(key)}
              disabled={checked}
              onClick={() => setSelected(key)}
            />
          ))}
        </div>
        {!checked && (
          <Button block disabled={!selected} onClick={handleCheck}>
            Check answer
          </Button>
        )}
      </Card>

      {checked && (
        <div className="fb on relative">
          <h1>{isCorrect ? 'Nice one!' : 'Not quite. Here’s why.'}</h1>
          {isCorrect && (
            <Sticker tone="butter" width={92} rotate={-8} className="absolute right-1 -top-12">
              +10 XP
            </Sticker>
          )}
          <div className="expl">
            <h3>Why</h3>
            <p className="m-0">{question.explanation}</p>
          </div>
          <p className="mb-2 inline-flex items-center gap-1 text-[13px] font-extrabold">
            {isCorrect ? '+10 XP earned' : 'Added to your review queue'} <XpIcon size={14} />
          </p>
          <Button block variant="secondary" loading={submitting} onClick={() => void handleNext()}>
            {submitting ? 'Syncing…' : index + 1 < questions.length ? 'Next →' : 'Finish →'}
          </Button>
        </div>
      )}
    </main>
  )
}
