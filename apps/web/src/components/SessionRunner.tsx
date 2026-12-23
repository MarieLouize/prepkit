import { useEffect, useRef, useState } from 'react'
import type { OptionKey } from '@prepkit/shared'
import type { SanitizedQuestion } from '../lib/api'
import {
  Button,
  Card,
  OptionButton,
  ProgressBar,
  SlideToStart,
  SubjectTag,
  type OptionState,
} from './ui'
import { ConfirmDialog } from './primitives'
import { ChevronLeft, ChevronRight, Clock, Flag, X } from './icons'

const LETTERS: OptionKey[] = ['A', 'B', 'C', 'D']

function formatTime(total: number): string {
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export interface SessionAttemptAnswer {
  questionId: string
  chosen?: string | null
  ms?: number
}

export default function SessionRunner({
  title,
  questions,
  durationMinutes,
  showStartSlide = false,
  onExit,
  onSubmit,
}: {
  title: string
  questions: SanitizedQuestion[]
  durationMinutes?: number | null
  showStartSlide?: boolean
  onExit: () => void
  onSubmit: (answers: SessionAttemptAnswer[]) => Promise<void>
}) {
  const totalSeconds = durationMinutes ? durationMinutes * 60 : 0
  const [started, setStarted] = useState(!showStartSlide)
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, OptionKey>>({})
  const [flagged, setFlagged] = useState<Set<string>>(new Set())
  const [submitOpen, setSubmitOpen] = useState(false)
  const [exitOpen, setExitOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const submittedRef = useRef(false)
  const startRef = useRef(Date.now())

  const total = questions.length
  const current = questions[index]
  const answeredCount = Object.keys(answers).length

  useEffect(() => {
    if (!started || submittedRef.current) return
    const id = window.setInterval(() => {
      setSecondsLeft((value) => (value <= 1 ? 0 : value - 1))
    }, 1000)
    return () => window.clearInterval(id)
  }, [started])

  useEffect(() => {
    startRef.current = Date.now()
  }, [index])

  async function submitNow() {
    if (submitting || submittedRef.current) return
    submittedRef.current = true
    setSubmitting(true)
    setError('')
    try {
      const elapsed = Date.now() - startRef.current
      await onSubmit(
        questions.map((question, questionIndex) => ({
          questionId: question.id,
          chosen: answers[question.id] ?? null,
          ms: questionIndex === index ? elapsed : 0,
        })),
      )
    } catch (err) {
      submittedRef.current = false
      setSubmitting(false)
      setSubmitOpen(false)
      setError(err instanceof Error ? err.message : 'Could not submit. Try again.')
    }
  }

  useEffect(() => {
    if (started && totalSeconds > 0 && secondsLeft === 0 && !submittedRef.current) {
      void submitNow()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, started])

  if (total === 0) return null

  const timerClass =
    secondsLeft <= 60 ? 'timer c' : secondsLeft <= 120 ? 'timer w' : 'timer'
  const progress = ((index + 1) / total) * 100

  if (!started) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
        <button type="button" className="lnk inline-flex items-center gap-1 self-start" onClick={onExit}>
          <X size={16} aria-hidden="true" />
          Close
        </button>
        <div>
          <p className="lab">{title}</p>
          <h1 className="mt-1 text-[28px]">Ready when you are</h1>
        </div>
        <Card>
          <ul className="grid gap-2 text-sm font-bold text-ink-600">
            <li>
              · {total} questions
              {durationMinutes ? ` · ${durationMinutes} minutes` : ''}
            </li>
            <li>· Four options, no negative marking</li>
            <li>· Flag tricky questions and come back</li>
            <li>· Answers are graded on the server when you submit</li>
          </ul>
        </Card>
        <Card style={{ background: 'var(--pk-sky-300)' }}>
          <p className="text-[13px] font-bold text-ink-900/70">
            {durationMinutes
              ? 'Exam pressure is part of the practice. The timer starts when you slide.'
              : 'Take your time. You can move between questions before submitting.'}
          </p>
        </Card>
        <SlideToStart label="Slide to start >>>" onStart={() => setStarted(true)} />
      </main>
    )
  }

  if (!current) return null

  function stateFor(key: OptionKey): OptionState {
    return answers[current!.id] === key ? 'selected' : 'idle'
  }

  function choose(key: OptionKey) {
    if (!current) return
    setError('')
    setAnswers((prev) => ({ ...prev, [current.id]: key }))
  }

  function toggleFlag() {
    if (!current) return
    setFlagged((prev) => {
      const next = new Set(prev)
      if (next.has(current.id)) next.delete(current.id)
      else next.add(current.id)
      return next
    })
  }

  function nextQuestion() {
    if (index + 1 < total) setIndex((value) => value + 1)
    else setSubmitOpen(true)
  }

  return (
    <>
      <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-5xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            className="lnk inline-flex items-center gap-1"
            onClick={() => (answeredCount > 0 ? setExitOpen(true) : onExit())}
          >
            <X size={16} aria-hidden="true" />
            Exit
          </button>
          {durationMinutes ? (
            <span className={timerClass}>
              <Clock size={18} aria-hidden="true" />
              {formatTime(secondsLeft)}
            </span>
          ) : (
            <span className="lab">{answeredCount} answered</span>
          )}
        </div>

        <div className="qn">
          <SubjectTag>{current.subject}</SubjectTag>
          <span className="lab">
            Question {index + 1} of {total}
          </span>
        </div>
        <ProgressBar value={progress} label={`${title} progress`} />

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start lg:gap-6">
          <div className="grid gap-4">
        <Card>
          {current.context && (
            <p className="mb-3 rounded-jf-md bg-cream-100 p-3 text-[13px] font-bold text-ink-600">
              {current.context}
            </p>
          )}
          <p className="q">{current.stem}</p>
          <div className="opts">
            {LETTERS.map((key) => (
              <OptionButton
                key={key}
                letter={key}
                text={current.options[key] ?? ''}
                state={stateFor(key)}
                onClick={() => choose(key)}
              />
            ))}
          </div>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              className="chip"
              aria-pressed={flagged.has(current.id)}
              onClick={toggleFlag}
            >
              <Flag size={16} aria-hidden="true" />
              {flagged.has(current.id) ? 'Flagged' : 'Flag'}
            </button>
            <span className="lab">{answeredCount} answered</span>
          </div>
          {error && (
            <p className="mt-2 text-[13px] font-bold text-coral-700" role="alert">
              {error}
            </p>
          )}
        </Card>

        <div className="pair">
          <Button
            variant="neutral"
            disabled={index === 0}
            onClick={() => setIndex((value) => value - 1)}
          >
            <ChevronLeft size={18} aria-hidden="true" />
            Back
          </Button>
          {index + 1 < total ? (
            <Button variant="secondary" onClick={nextQuestion}>
              Next
              <ChevronRight size={18} aria-hidden="true" />
            </Button>
          ) : (
            <Button loading={submitting} onClick={() => setSubmitOpen(true)}>
              {submitting ? 'Submitting…' : 'Submit'}
            </Button>
          )}
        </div>
          </div>

        <section className="grid gap-2 lg:sticky lg:top-24">
          <h2 className="text-[18px]">Questions</h2>
          <div className="pal">
            {questions.map((question, questionIndex) => {
              const classes = [
                'pq',
                answers[question.id] ? 'a' : '',
                flagged.has(question.id) ? 'f' : '',
                questionIndex === index ? 'c' : '',
              ]
                .join(' ')
                .trim()
              return (
                <button
                  key={question.id}
                  type="button"
                  className={classes}
                  aria-label={`Question ${questionIndex + 1}`}
                  onClick={() => setIndex(questionIndex)}
                >
                  {questionIndex + 1}
                </button>
              )
            })}
          </div>
          <p className="text-xs text-ink-600">Green attempted · yellow flagged · outline current.</p>
        </section>
          </div>

        <Button block variant="neutral" loading={submitting} onClick={() => setSubmitOpen(true)}>
          {submitting ? 'Submitting…' : `Submit ${title.toLowerCase()}`}
        </Button>
      </main>

      <ConfirmDialog
        open={submitOpen}
        onOpenChange={setSubmitOpen}
        title={`Submit ${title.toLowerCase()}?`}
        description={`${answeredCount} of ${total} answered. You cannot change answers after submitting.`}
        confirmLabel={submitting ? 'Submitting…' : 'Submit'}
        confirmLoading={submitting}
        onConfirm={() => {
          void submitNow()
        }}
      />
      <ConfirmDialog
        open={exitOpen}
        onOpenChange={setExitOpen}
        title={`Leave ${title.toLowerCase()}?`}
        description="Your answers will not be submitted."
        confirmLabel="Leave"
        cancelLabel="Stay"
        destructive
        onConfirm={onExit}
      />
    </>
  )
}
