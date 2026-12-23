import { useState } from 'react'
import type { OptionKey } from '@prepkit/shared'
import type { DiagnosticQuestion } from '../data/biology-diagnostic'
import {
  Button,
  Card,
  CoinIcon,
  OptionButton,
  ProgressBar,
  SubjectTag,
  XpIcon,
  type OptionState,
} from '../components/ui'
import { ChevronLeft } from '../components/icons'

interface DiagnosticProps {
  questions: DiagnosticQuestion[]
  coins: number
  onCorrect: () => void
  onCancel: () => void
  onComplete: (answers: Record<string, OptionKey>) => void
  storageKey?: string
}

const LETTERS: OptionKey[] = ['A', 'B', 'C', 'D']

function readAnswers(key?: string): Record<string, OptionKey> {
  if (!key) return {}
  try {
    const raw = sessionStorage.getItem(key)
    return raw ? (JSON.parse(raw) as Record<string, OptionKey>) : {}
  } catch {
    return {}
  }
}

export default function Diagnostic({
  questions,
  coins,
  onCorrect,
  onCancel,
  onComplete,
  storageKey,
}: DiagnosticProps) {
  const [answers, setAnswers] = useState<Record<string, OptionKey>>(() => readAnswers(storageKey))
  const [index, setIndex] = useState(() => {
    const saved = readAnswers(storageKey)
    const firstUnanswered = questions.findIndex((item) => !saved[item.id])
    return firstUnanswered === -1 ? 0 : firstUnanswered
  })
  const [selected, setSelected] = useState<OptionKey | null>(null)
  const [checked, setChecked] = useState(false)

  const total = questions.length
  const current = questions[index]

  if (!current) return null

  const question: DiagnosticQuestion = current

  const isCorrect = checked && selected === question.answer
  const progress = ((index + (checked ? 1 : 0)) / total) * 100

  function stateFor(key: OptionKey): OptionState {
    if (!checked) return selected === key ? 'selected' : 'idle'
    if (key === question.answer) return 'correct'
    if (key === selected) return 'wrong'
    return 'idle'
  }

  function handleCheck() {
    if (!selected || checked) return
    setChecked(true)
    const next = { ...answers, [question.id]: selected }
    setAnswers(next)
    if (storageKey) {
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(next))
      } catch {}
    }
    if (selected === question.answer) onCorrect()
  }

  function handleNext() {
    if (index + 1 < total) {
      setIndex(index + 1)
      setSelected(null)
      setChecked(false)
    } else {
      if (storageKey) {
        try {
          sessionStorage.removeItem(storageKey)
        } catch {}
      }
      onComplete(answers)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-3xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          className="lnk inline-flex items-center gap-1"
          onClick={onCancel}
        >
          <ChevronLeft size={18} aria-hidden="true" />
          Exit
        </button>
        <span className="cur" aria-label={`${coins} gems`}>
          <CoinIcon />
          {coins}
        </span>
      </div>

      <div className="qn">
        <SubjectTag>Biology</SubjectTag>
        <span className="lab">
          Question {index + 1} of {total}
        </span>
      </div>
      <ProgressBar value={progress} label="Diagnostic progress" />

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
          <h1>{isCorrect ? 'Correct!' : 'Not quite.'}</h1>
          <p className="mx-auto mb-3 font-bold">
            {isCorrect ? (
              <span className="inline-flex items-center gap-1">
                You earned 30 XP <XpIcon />
              </span>
            ) : (
              'Here is why. Let us learn it together.'
            )}
          </p>
          <div className="expl">
            <h3>Why</h3>
            <p className="m-0">{question.explanation}</p>
          </div>
          <Button block variant="secondary" onClick={handleNext}>
            {index + 1 < total ? 'Next →' : 'See result →'}
          </Button>
        </div>
      )}
    </main>
  )
}
