import { useState } from 'react'
import type { OptionKey } from '@prepkit/shared'
import type { LessonContent } from '../data/mock'
import type { DiagnosticQuestion } from '../data/biology-diagnostic'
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
import { ArrowRight } from '../components/icons'

const LETTERS: OptionKey[] = ['A', 'B', 'C', 'D']

export default function Checkpoint({
  lesson,
  onDone,
  onBack,
  onBackToPath,
  onNextTopic,
}: {
  lesson: LessonContent
  onDone: () => void
  onBack: () => void
  onBackToPath?: () => void
  onNextTopic?: () => void
}) {
  const questions = lesson.checkpoints
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<OptionKey | null>(null)
  const [checked, setChecked] = useState(false)
  const [correct, setCorrect] = useState(0)
  const [finished, setFinished] = useState(false)

  const current = questions[index]

  if (finished) {
    const pct = Math.round((correct / Math.max(1, questions.length)) * 100)
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
        <Card className="relative text-center" style={{ background: 'var(--pk-lime-300)' }}>
          <div className="blobart mx-auto" style={{ background: 'var(--pk-paper-50)' }} aria-hidden="true">
            🌱
          </div>
          <h1 className="mt-2 text-[28px]">Checkpoint complete!</h1>
          <p className="mt-1 font-bold text-ink-900/70">
            You got {correct} of {questions.length} right.
          </p>
          <div className="mt-3 flex items-center justify-center gap-2">
            <span className="pk-badge" style={{ background: 'var(--pk-paper-50)' }}>
              {pct}% accuracy
            </span>
            <span className="pk-badge" style={{ background: 'var(--pk-paper-50)' }}>
              +80 XP <XpIcon size={14} />
            </span>
          </div>
          <Sticker tone="butter" width={92} rotate={-8} className="absolute -right-2 -top-3">
            +80 XP
          </Sticker>
        </Card>
        <div className="grid gap-2">
          {onNextTopic && (
            <Button block onClick={onNextTopic}>
              Next topic
              <ArrowRight size={18} aria-hidden="true" />
            </Button>
          )}
          <Button
            block
            variant={onNextTopic ? 'neutral' : 'primary'}
            onClick={onBackToPath ?? onDone}
          >
            Back to path
          </Button>
        </div>
      </main>
    )
  }

  if (!current) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
        <BackLink label="Lesson" onClick={onBack} />
        <Card>
          <h2 className="text-[22px]">No checkpoints yet</h2>
          <p className="mt-1 text-sm font-bold text-ink-600">This lesson has not been authored yet.</p>
          <div className="mt-3">
            <Button block onClick={onDone}>
              Back to path
            </Button>
          </div>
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
  }

  function handleNext() {
    if (index + 1 < questions.length) {
      setIndex(index + 1)
      setSelected(null)
      setChecked(false)
    } else {
      setFinished(true)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
      <BackLink label="Lesson" onClick={onBack} />

      <div className="qn">
        <SubjectTag>{lesson.topic}</SubjectTag>
        <span className="lab">
          Checkpoint {index + 1} of {questions.length}
        </span>
      </div>
      <ProgressBar value={progress} label="Checkpoint progress" />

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
        <div className="fb on">
          <h1>{isCorrect ? 'Nice one!' : 'Not quite. Here’s why.'}</h1>
          <div className="expl">
            <h3>Why</h3>
            <p className="m-0">{question.explanation}</p>
          </div>
          <Button block variant="secondary" onClick={handleNext}>
            {index + 1 < questions.length ? 'Next →' : 'Finish →'}
          </Button>
        </div>
      )}
    </main>
  )
}
