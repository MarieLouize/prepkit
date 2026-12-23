import { useEffect, useState } from 'react'
import type { OptionKey } from '@prepkit/shared'
import type { DiagnosticQuestion } from '../data/biology-diagnostic'
import { scoreDiagnostic, type DiagnosticResult } from '../lib/score'
import {
  Button,
  Card,
  OptionButton,
  ProgressBar,
  SlideToStart,
  SubjectTag,
  type OptionState,
} from '../components/ui'
import { ConfirmDialog } from '../components/primitives'
import { ChevronLeft, ChevronRight, Clock, Flag, X } from '../components/icons'

const LETTERS: OptionKey[] = ['A', 'B', 'C', 'D']
const DURATION = 600

function formatTime(total: number): string {
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export default function Simulator({
  questions,
  onComplete,
  onBack,
}: {
  questions: DiagnosticQuestion[]
  onComplete: (result: DiagnosticResult, answers: Record<string, OptionKey>) => void
  onBack: () => void
}) {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, OptionKey>>({})
  const [flagged, setFlagged] = useState<Set<string>>(new Set())
  const [secondsLeft, setSecondsLeft] = useState(DURATION)
  const [started, setStarted] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [submitOpen, setSubmitOpen] = useState(false)
  const [exitOpen, setExitOpen] = useState(false)

  const total = questions.length
  const current = questions[index]
  const answeredCount = Object.keys(answers).length

  useEffect(() => {
    if (submitted || !started) return
    const id = window.setInterval(() => {
      setSecondsLeft((value) => (value <= 1 ? 0 : value - 1))
    }, 1000)
    return () => window.clearInterval(id)
  }, [submitted, started])

  useEffect(() => {
    if (started && secondsLeft === 0 && !submitted) {
      finish()
    }
  })

  function finish() {
    if (submitted) return
    setSubmitted(true)
    onComplete(scoreDiagnostic(questions, answers), answers)
  }

  if (!current) return null

  const question: DiagnosticQuestion = current

  const timerClass =
    secondsLeft <= 60 ? 'timer c' : secondsLeft <= 120 ? 'timer w' : 'timer'
  const progress = ((index + 1) / total) * 100

  function optionState(key: OptionKey): OptionState {
    return answers[question.id] === key ? 'selected' : 'idle'
  }

  function choose(key: OptionKey) {
    if (!current) return
    setAnswers((prev) => ({ ...prev, [question.id]: key }))
  }

  function toggleFlag() {
    if (!current) return
    setFlagged((prev) => {
      const next = new Set(prev)
      if (next.has(question.id)) next.delete(question.id)
      else next.add(question.id)
      return next
    })
  }

  if (!started) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
        <button type="button" className="lnk inline-flex items-center gap-1 self-start" onClick={onBack}>
          <X size={16} aria-hidden="true" />
          Close
        </button>
        <div>
          <p className="lab">Biology mock</p>
          <h1 className="mt-1 text-[28px]">Ready when you are</h1>
        </div>
        <Card>
          <ul className="grid gap-2 text-sm font-bold text-ink-600">
            <li>· {total} questions · {Math.round(DURATION / 60)} minutes</li>
            <li>· Four options, no negative marking</li>
            <li>· Flag tricky questions and come back</li>
            <li>· Works offline; results sync later</li>
          </ul>
        </Card>
        <Card style={{ background: 'var(--pk-sky-300)' }}>
          <p className="text-[13px] font-bold text-ink-900/70">
            Exam pressure is part of the practice. The timer starts when you slide.
          </p>
        </Card>
        <SlideToStart onStart={() => setStarted(true)} />
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-4xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          className="lnk inline-flex items-center gap-1"
          onClick={() => setExitOpen(true)}
        >
          <X size={16} aria-hidden="true" />
          Exit
        </button>
        <span className={timerClass}>
          <Clock size={18} aria-hidden="true" />
          {formatTime(secondsLeft)}
        </span>
      </div>

      <div className="qn">
        <SubjectTag>Biology</SubjectTag>
        <span className="lab">
          Question {index + 1} of {total}
        </span>
      </div>
      <ProgressBar value={progress} label="Mock progress" />

      <Card>
        <p className="q">{question.stem}</p>
        <div className="opts">
          {LETTERS.map((key) => (
            <OptionButton
              key={key}
              letter={key}
              text={question.options[key]}
              state={optionState(key)}
              onClick={() => choose(key)}
            />
          ))}
        </div>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            className="chip"
            aria-pressed={flagged.has(question.id)}
            onClick={toggleFlag}
          >
            <Flag size={16} aria-hidden="true" />
            Flag
          </button>
          <span className="lab">{answeredCount} answered</span>
        </div>
      </Card>

      <div className="pair">
        <Button variant="neutral" disabled={index === 0} onClick={() => setIndex((value) => value - 1)}>
          <ChevronLeft size={18} aria-hidden="true" />
          Back
        </Button>
        {index + 1 < total ? (
          <Button variant="secondary" onClick={() => setIndex((value) => value + 1)}>
            Next
            <ChevronRight size={18} aria-hidden="true" />
          </Button>
        ) : (
          <Button onClick={() => setSubmitOpen(true)}>Submit</Button>
        )}
      </div>

      <section className="grid gap-2">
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

      <Button block variant="neutral" onClick={() => setSubmitOpen(true)}>
        Submit mock
      </Button>

      <ConfirmDialog
        open={submitOpen}
        onOpenChange={setSubmitOpen}
        title="Submit mock?"
        description={`${answeredCount} of ${total} answered. You cannot change answers after submitting.`}
        confirmLabel="Submit"
        onConfirm={finish}
      />
      <ConfirmDialog
        open={exitOpen}
        onOpenChange={setExitOpen}
        title="Leave the mock?"
        description="Your answers for this mock will be lost."
        confirmLabel="Leave"
        cancelLabel="Stay"
        destructive
        onConfirm={onBack}
      />
    </main>
  )
}
