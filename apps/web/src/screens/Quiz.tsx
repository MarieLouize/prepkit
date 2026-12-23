import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { OptionKey } from '@prepkit/shared'
import {
  Button,
  Card,
  CoinIcon,
  OptionButton,
  ProgressBar,
  StatTile,
  Sticker,
  SubjectTag,
  type OptionState,
} from '../components/ui'
import { ConfirmDialog, ErrorState, toast } from '../components/primitives'
import {
  ArrowLeft,
  CircleCheck,
  CircleX,
  Clock,
  Flag,
  Lightbulb,
  RefreshCw,
  Trophy,
} from '../components/icons'
import { quizQuestions, topicFromSlug } from '../data/mock'
import { findTopicAnywhere, isAuthored } from '../data/syllabus'
import { useAppStore } from '../state/appStore'
import { useAuthStore } from '../state/authStore'
import { api } from '../lib/api'

const LETTERS: OptionKey[] = ['A', 'B', 'C', 'D']
const HINT_COST = 5

type Phase = 'answering' | 'results'
type AnswerState = 'unanswered' | 'correct' | 'wrong'

interface QRecord {
  selected: OptionKey | null
  state: AnswerState
  checked: boolean
  hintUsed: boolean
  eliminated: OptionKey | null
}

function blankRecords(count: number): QRecord[] {
  return Array.from({ length: count }, () => ({
    selected: null,
    state: 'unanswered',
    checked: false,
    hintUsed: false,
    eliminated: null,
  }))
}

const EMPTY_RECORD: QRecord = {
  selected: null,
  state: 'unanswered',
  checked: false,
  hintUsed: false,
  eliminated: null,
}

function formatTime(total: number) {
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export default function Quiz() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { topicId } = useParams()
  const [searchParams] = useSearchParams()
  const requestedCount = Number(searchParams.get('count'))
  const quizCount = [5, 10, 20, 50].includes(requestedCount) ? requestedCount : 8
  const slug = topicId ?? 'cell-biology'
  const resolved = findTopicAnywhere(slug)
  const topic = resolved?.topic.topic ?? topicFromSlug(slug)
  const authored = resolved ? isAuthored(resolved.meta.code) : false
  const backTo =
    authored && resolved ? `/learn/${resolved.meta.slug}?topic=${slug}` : '/practice'

  const coins = useAppStore((state) => state.coins)
  const addCoins = useAppStore((state) => state.addCoins)
  const addXp = useAppStore((state) => state.addXp)
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const topicQuery = useQuery({
    queryKey: ['topic', slug],
    queryFn: () => api.content.topic(slug),
    enabled: realUser,
  })
  const remoteQuestionsQuery = useQuery({
    queryKey: ['practice', 'quiz', slug, quizCount],
    queryFn: () =>
      api.practice.questions({
        subject: topicQuery.data!.subject,
        topicId: slug,
        count: quizCount,
      }),
    enabled: realUser && Boolean(topicQuery.data?.subject),
  })
  const localQuestions = useMemo(() => quizQuestions(topic).slice(0, quizCount), [topic, quizCount])
  const questions = useMemo(
    () =>
      realUser
        ? (remoteQuestionsQuery.data ?? []).map((question) => ({
            id: question.id,
            topic: question.topicId,
            stem: question.stem,
            options: question.options as Record<OptionKey, string>,
            answer: question.answer as OptionKey,
            explanation: question.explanation ?? '',
          }))
        : localQuestions,
    [localQuestions, realUser, remoteQuestionsQuery.data],
  )
  const displayTopic = realUser ? (topicQuery.data?.title ?? slug) : topic

  const [phase, setPhase] = useState<Phase>('answering')
  const [records, setRecords] = useState<QRecord[]>(() => blankRecords(questions.length))
  const [index, setIndex] = useState(0)
  const [flagged, setFlagged] = useState<Set<number>>(new Set())
  const [elapsed, setElapsed] = useState(0)
  const [showExit, setShowExit] = useState(false)
  const [showSubmit, setShowSubmit] = useState(false)
  const [showReview, setShowReview] = useState(false)
  const [xpEarned, setXpEarned] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [attemptKey, setAttemptKey] = useState(() => `quiz-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`)

  useEffect(() => {
    setPhase('answering')
    setRecords(blankRecords(questions.length))
    setIndex(0)
    setFlagged(new Set<number>())
    setElapsed(0)
    setShowReview(false)
    setShowExit(false)
    setShowSubmit(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic, questions.length])

  useEffect(() => {
    if (phase !== 'answering') return
    const id = window.setInterval(() => setElapsed((value) => value + 1), 1000)
    return () => window.clearInterval(id)
  }, [phase])

  if (realUser && (topicQuery.isLoading || remoteQuestionsQuery.isLoading)) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
        <Card>
          <p className="text-sm font-bold text-ink-600">Loading quiz…</p>
        </Card>
      </main>
    )
  }
  if (realUser && (topicQuery.isError || remoteQuestionsQuery.isError)) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
        <Card>
          <ErrorState
            title="Could not load this quiz"
            description="Check your connection and try again."
            onRetry={() => {
              void topicQuery.refetch()
              void remoteQuestionsQuery.refetch()
            }}
          />
        </Card>
      </main>
    )
  }
  if (realUser && questions.length === 0) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
        <Card>
          <ErrorState
            title="No questions yet"
            description="This topic does not have practice questions yet."
            onRetry={() => navigate('/practice')}
          />
        </Card>
      </main>
    )
  }

  const total = questions.length
  const question = questions[index]
  const record = records[index] ?? EMPTY_RECORD
  const isFlagged = flagged.has(index)
  const answeredCount = records.filter((item) => item.checked).length
  const correctCount = records.filter((item) => item.state === 'correct').length
  const pct = Math.round((correctCount / Math.max(1, total)) * 100)

  function updateRecord(next: QRecord) {
    setRecords((prev) => prev.map((item, i) => (i === index ? next : item)))
  }

  function select(key: OptionKey) {
    if (!question || record.checked || record.eliminated === key) return
    updateRecord({ ...record, selected: key })
  }

  function check() {
    if (!question || !record.selected || record.checked) return
    const ok = record.selected === question.answer
    updateRecord({ ...record, checked: true, state: ok ? 'correct' : 'wrong' })
  }

  async function applyHint() {
    if (!question || record.hintUsed || record.checked || coins < HINT_COST) return
    try {
      if (realUser) {
        await api.gems.spend({
          reason: 'hint',
          refId: `${attemptKey}:${question.id}`,
        })
      }
      addCoins(-HINT_COST)
      const wrongKey = LETTERS.find((key) => key !== question.answer && key !== record.eliminated)
      updateRecord({ ...record, hintUsed: true, eliminated: wrongKey ?? null })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not use a hint')
    }
  }

  function toggleFlag() {
    setFlagged((prev) => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  function nextQuestion() {
    if (index + 1 < total) setIndex(index + 1)
    else setShowSubmit(true)
  }

  async function submit() {
    if (submitting) return
    const correct = records.filter((item) => item.state === 'correct').length
    setSubmitting(true)
    try {
      if (realUser) {
        const attempts = records
          .map((item, i) => ({ item, question: questions[i] }))
          .filter(({ item, question }) => question && item.checked && item.selected)
          .map(({ item, question }) => ({
            clientId: `${attemptKey}:${question!.id}`,
            questionId: question!.id,
            chosen: item.selected,
            mode: 'drill' as const,
            answeredAt: new Date().toISOString(),
          }))
        const response = await api.attempts.sync(attempts)
        setXpEarned(response.xpGained)
        if (response.xpGained > 0) addXp(response.xpGained)
        if (response.gemsGained > 0) addCoins(response.gemsGained)
        void queryClient.invalidateQueries({ queryKey: ['me'] })
        void queryClient.invalidateQueries({ queryKey: ['progress'] })
      } else {
        const xp = 20 + correct * 10
        setXpEarned(xp)
        addXp(xp)
      }
      setPhase('results')
      setShowSubmit(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not submit your quiz')
    } finally {
      setSubmitting(false)
    }
  }

  function retry() {
    setRecords(blankRecords(questions.length))
    setIndex(0)
    setFlagged(new Set<number>())
    setElapsed(0)
    setXpEarned(0)
    setShowReview(false)
    setAttemptKey(`quiz-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`)
    setPhase('answering')
  }

  if (phase === 'results') {
    const correct = records.filter((item) => item.state === 'correct').length
    const tone = pct >= 70 ? 'var(--pk-lime-300)' : 'var(--pk-sky-300)'
    const message =
      pct >= 80
        ? 'Strong work — you’re ready for this topic.'
        : pct >= 50
          ? 'Good progress — review the misses and go again.'
          : 'Every miss is a win when you review it. Keep going.'

    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-6 lg:max-w-2xl lg:px-8">
        <section
          className="relative p-6 text-center"
          style={{ background: tone, borderRadius: 'var(--pk-r-xl)' }}
        >
          <div
            className="mx-auto grid h-16 w-16 place-items-center rounded-full border-2 border-line"
            style={{ background: 'var(--pk-paper-50)' }}
          >
            <Trophy size={30} aria-hidden="true" />
          </div>
          <p className="lab mt-3">{displayTopic} quiz</p>
          <div className="num text-[56px]">{pct}%</div>
          <p className="mt-1 text-sm font-bold text-ink-900/70">
            {correct} of {total} correct
          </p>
          <p className="mt-2 text-[13px] font-extrabold">{message}</p>
          <Sticker tone="butter" width={92} rotate={9} className="absolute -right-2 -top-3">
            +{xpEarned} XP
          </Sticker>
        </section>

        <div className="grid grid-cols-3 gap-3">
          <StatTile label="Correct" value={`${correct}/${total}`} hint="questions" tone="mint" />
          <StatTile label="Time" value={formatTime(elapsed)} hint="elapsed" tone="sky" />
          <StatTile label="XP" value={`+${xpEarned}`} hint="earned" tone="lime" />
        </div>

        <Button block variant="neutral" onClick={() => setShowReview((value) => !value)}>
          {showReview ? 'Hide answers' : 'Review answers'}
        </Button>

        {showReview && (
          <section className="grid gap-3">
            {questions.map((item, i) => {
              const itemRecord = records[i]
              const ok = itemRecord?.state === 'correct'
              const chosen = itemRecord?.selected
                ? `${itemRecord.selected}. ${item.options[itemRecord.selected]}`
                : '—'
              return (
                <Card key={item.id}>
                  <div className="flex items-center justify-between">
                    <span className="lab">Question {i + 1}</span>
                    <span
                      className="inline-flex items-center gap-1 text-[12px] font-extrabold"
                      style={{
                        color: ok ? 'var(--pk-lime-700)' : 'var(--pk-coral-700)',
                      }}
                    >
                      {ok ? (
                        <>
                          <CircleCheck size={14} aria-hidden="true" /> Correct
                        </>
                      ) : (
                        <>
                          <CircleX size={14} aria-hidden="true" /> Review
                        </>
                      )}
                    </span>
                  </div>
                  <p className="mt-1 text-[15px] font-semibold">{item.stem}</p>
                  <p className="mt-2 text-sm text-ink-600">
                    Your answer: <b>{chosen}</b> · Correct:{' '}
                    <b>
                      {item.answer}. {item.options[item.answer]}
                    </b>
                  </p>
                  <p className="mt-1 text-sm">{item.explanation}</p>
                </Card>
              )
            })}
          </section>
        )}

        <div className="grid gap-2">
          <Button block onClick={() => navigate(backTo)}>
            Back to topic
          </Button>
          <Button block variant="neutral" onClick={retry}>
            <RefreshCw size={16} aria-hidden="true" /> Try again
          </Button>
        </div>
      </main>
    )
  }

  if (!question) return null

  function stateFor(key: OptionKey): OptionState {
    if (record.checked) {
      if (key === question!.answer) return 'correct'
      if (key === record.selected) return 'wrong'
      return 'idle'
    }
    return record.selected === key ? 'selected' : 'idle'
  }

  return (
    <>
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col lg:max-w-5xl">
        <header className="sticky top-0 z-10 border-b border-cream-200 bg-cream-100/95 px-5 py-3 backdrop-blur lg:px-8">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              className="pk-icon-btn flex-none"
              aria-label="Exit quiz"
              onClick={() => (answeredCount > 0 ? setShowExit(true) : navigate(backTo))}
            >
              <ArrowLeft size={19} aria-hidden="true" />
            </button>
            <div className="min-w-0 flex-1">
              <p className="lab">Topic quiz</p>
              <p className="truncate text-[14px] font-extrabold leading-tight">{displayTopic}</p>
            </div>
            <span className="cur flex-none">
              <Clock size={14} aria-hidden="true" />
              {formatTime(elapsed)}
            </span>
          </div>
          <div className="mt-2.5 flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <ProgressBar value={((index + 1) / total) * 100} label="Quiz progress" />
            </div>
            <span className="lab flex-none">
              {index + 1}/{total}
            </span>
          </div>
        </header>

        <div className="grid gap-4 px-5 py-4 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start lg:gap-6 lg:px-8">
          <div className="grid gap-4">
          <div className="flex items-center justify-between gap-2">
            <SubjectTag>{displayTopic}</SubjectTag>
            <button
              type="button"
              className="chip inline-flex items-center gap-1.5"
              aria-pressed={isFlagged}
              onClick={toggleFlag}
            >
              <Flag size={14} aria-hidden="true" />
              {isFlagged ? 'Flagged' : 'Flag'}
            </button>
          </div>

          <Card>
            <div className="qn">
              <span className="lab">
                Question {index + 1} of {total}
              </span>
              {record.hintUsed && (
                <span className="pk-badge" style={{ background: 'var(--pk-butter-300)' }}>
                  Hint used
                </span>
              )}
            </div>
            <p className="q">{question.stem}</p>
            <div className="opts">
              {LETTERS.map((key) => (
                <OptionButton
                  key={key}
                  letter={key}
                  text={question.options[key]}
                  state={stateFor(key)}
                  disabled={record.checked || record.eliminated === key}
                  className={
                    record.eliminated === key && !record.checked
                      ? 'opacity-40 line-through'
                      : ''
                  }
                  onClick={() => select(key)}
                />
              ))}
            </div>

            {!record.checked ? (
              <div className="grid gap-2">
                <Button block disabled={!record.selected} onClick={check}>
                  Check answer
                </Button>
                {record.hintUsed && (
                  <div
                    className="flex items-start gap-2 rounded-jf-md p-3 text-[13px] font-bold"
                    style={{ background: 'var(--pk-butter-300)' }}
                  >
                    <Lightbulb size={15} className="mt-0.5 flex-none" aria-hidden="true" />
                    One wrong option has been removed. Pick the best remaining answer.
                  </div>
                )}
                <div className="flex justify-end">
                  <button
                    type="button"
                    className="chip inline-flex items-center gap-1.5"
                    disabled={record.hintUsed || coins < HINT_COST}
                    style={
                      record.hintUsed || coins < HINT_COST ? { opacity: 0.5 } : undefined
                    }
                    aria-label={
                      record.hintUsed ? 'Hint used' : `Get a hint for ${HINT_COST} gems`
                    }
                    onClick={() => void applyHint()}
                  >
                    <Lightbulb size={14} aria-hidden="true" />
                    {record.hintUsed ? (
                      'Hint used'
                    ) : (
                      <>
                        Hint · {HINT_COST} <CoinIcon size={13} />
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid gap-3">
                <div className="fb on relative">
                  <h1>{record.state === 'correct' ? 'Nice one!' : 'Not quite. Here’s why.'}</h1>
                  <div className="expl">
                    <h3>Why</h3>
                    <p className="m-0">{question.explanation}</p>
                  </div>
                </div>
                <Button block onClick={nextQuestion}>
                  {index + 1 < total ? 'Next question' : 'Review & submit'}
                </Button>
              </div>
            )}
          </Card>
          </div>

          <section className="lg:sticky lg:top-24">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px]">Question navigator</h2>
              <button type="button" className="lnk" onClick={() => setShowSubmit(true)}>
                Submit quiz
              </button>
            </div>
            <div className="pal mt-2">
              {questions.map((_, i) => {
                const itemRecord = records[i]
                const wrong = Boolean(itemRecord?.checked && itemRecord.state === 'wrong')
                const classes = [
                  'pq',
                  itemRecord?.checked && itemRecord.state === 'correct' ? 'a' : '',
                  flagged.has(i) ? 'f' : '',
                  i === index ? 'c' : '',
                ]
                  .join(' ')
                  .trim()
                return (
                  <button
                    key={i}
                    type="button"
                    className={classes}
                    style={wrong ? { background: 'rgb(var(--rgb-coral-300) / 0.65)' } : undefined}
                    aria-label={`Question ${i + 1}${
                      itemRecord?.checked ? `, ${itemRecord.state}` : ', unanswered'
                    }${flagged.has(i) ? ', flagged' : ''}`}
                    onClick={() => setIndex(i)}
                  >
                    {i + 1}
                  </button>
                )
              })}
            </div>
            <p className="mt-2 text-[11px] font-bold text-ink-600">
              Mint correct · coral to review · yellow flagged · outline current.
            </p>
          </section>
        </div>
      </main>

      <ConfirmDialog
        open={showSubmit}
        onOpenChange={setShowSubmit}
        title="Submit quiz?"
        description={`${answeredCount} of ${total} answered${
          flagged.size > 0 ? ` · ${flagged.size} flagged` : ''
        }. You cannot change answers after submitting.`}
        confirmLabel={submitting ? 'Submitting…' : 'Submit'}
        confirmLoading={submitting}
        cancelLabel="Keep going"
        onConfirm={() => void submit()}
      />
      <ConfirmDialog
        open={showExit}
        onOpenChange={setShowExit}
        title="Leave the quiz?"
        description="Your answers for this quiz will be lost."
        confirmLabel="Leave"
        cancelLabel="Stay"
        destructive
        onConfirm={() => navigate(backTo)}
      />
    </>
  )
}
