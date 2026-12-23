import { useState, type ReactNode } from 'react'
import type { LessonBlock, QuizBlock } from '../data/lessonBlocks'
import RichText from './RichText'
import {
  BookOpen,
  Brain,
  Check,
  Lightbulb,
  ListChecks,
  PenLine,
  Star,
  Unlock,
  X,
} from './icons'
import { CoinIcon } from './ui'

export interface QuizResult {
  done: boolean
  correct: boolean
  usedHelp: boolean
}

const HINT_COST = 5
const REVEAL_COST = 15
const CARD_TONES = [
  'var(--pk-mint-100)',
  'var(--pk-sky-300)',
  'var(--pk-butter-300)',
  'var(--pk-lilac-300)',
]

function chipButtonClass(disabled?: boolean) {
  return [
    'flex items-center justify-center gap-1 rounded-full border-2 border-line px-2.5 py-2 text-[11px] font-extrabold shadow-lip',
    disabled
      ? 'cursor-not-allowed border-cream-300 bg-cream-200 text-ink-600 shadow-none'
      : 'bg-paper-50 active:translate-y-[2px] active:shadow-none',
  ].join(' ')
}

function CardShell({
  label,
  tone,
  icon,
  children,
}: {
  label?: string
  tone?: string
  icon?: ReactNode
  children: ReactNode
}) {
  const bg = tone ?? 'var(--pk-paper-50)'
  return (
    <section className="rounded-jf-lg p-5" style={{ background: bg, boxShadow: 'var(--pk-soft)' }}>
      {label && (
        <div className="mb-2.5 flex items-center gap-2">
          {icon && (
            <span
              className="grid h-7 w-7 flex-none place-items-center rounded-full border-2 border-line"
              style={{ background: 'var(--pk-paper-50)' }}
              aria-hidden="true"
            >
              {icon}
            </span>
          )}
          <p className="lab" style={{ color: 'var(--pk-ink-900)' }}>
            {label}
          </p>
        </div>
      )}
      {children}
    </section>
  )
}

function CompletedQuiz({ block, result }: { block: QuizBlock; result: QuizResult }) {
  let answer = ''
  if (block.quizType === 'mcq') {
    const option = block.options[block.correctIndex]
    answer = `${String.fromCharCode(65 + block.correctIndex)}. ${option}`
  } else if (block.quizType === 'fill_blank') {
    answer = block.answers.join(', ')
  } else {
    answer = block.pairs.map((pair) => `${pair.item} → ${pair.match}`).join('; ')
  }
  return (
    <div className="grid gap-3">
      <CardShell label="Question" icon={<BookOpen size={14} />}>
        <RichText content={block.question} />
      </CardShell>
      <div
        className="rounded-jf-lg p-4"
        style={{ background: result.correct ? 'var(--pk-mint-100)' : 'var(--pk-butter-300)' }}
      >
        <p className="flex items-center gap-2 text-[13px] font-extrabold">
          <span
            className="grid h-6 w-6 flex-none place-items-center rounded-full border-2 border-line"
            style={{ background: 'var(--pk-paper-50)' }}
            aria-hidden="true"
          >
            {result.correct ? <Check size={14} /> : <Unlock size={13} />}
          </span>
          {result.correct ? 'Nice one! Correct.' : 'Answer revealed.'}
        </p>
        <div
          className="mt-2.5 rounded-jf-md px-3 py-2 text-[13px] font-bold"
          style={{ background: 'var(--pk-paper-50)' }}
        >
          Answer: <b>{answer}</b>
        </div>
        <p className="mt-2 text-sm font-semibold">{block.explanation}</p>
      </div>
    </div>
  )
}

function WrongBox({ explanation }: { explanation: string }) {
  return (
    <div className="rounded-jf-lg p-4" style={{ background: 'rgb(var(--rgb-coral-300) / 0.45)' }}>
      <p className="flex items-center gap-2 text-[13px] font-extrabold">
        <span
          className="grid h-6 w-6 flex-none place-items-center rounded-full border-2 border-line"
          style={{ background: 'var(--pk-paper-50)' }}
          aria-hidden="true"
        >
          <X size={13} />
        </span>
        Not quite. Here’s why.
      </p>
      <p className="mt-1.5 text-sm font-semibold">{explanation}</p>
    </div>
  )
}

function McqBody({
  block,
  eliminated,
  onSolved,
}: {
  block: Extract<QuizBlock, { quizType: 'mcq' }>
  eliminated: number | null
  onSolved: (correct: boolean) => void
}) {
  const [selected, setSelected] = useState<number | null>(null)
  const [wrong, setWrong] = useState<number | null>(null)

  function check() {
    if (selected === null) return
    if (selected === block.correctIndex) onSolved(true)
    else setWrong(selected)
  }

  return (
    <div className="grid gap-3">
      <div className="grid gap-2.5">
        {block.options.map((option, i) => {
          const isEliminated = eliminated === i
          const isWrong = wrong === i
          const isSelected = selected === i
          return (
            <button
              key={i}
              type="button"
              className={`opt ${isWrong ? 'no' : ''}`}
              aria-pressed={isSelected}
              disabled={isEliminated || wrong !== null}
              style={isEliminated ? { opacity: 0.35, textDecoration: 'line-through' } : undefined}
              onClick={() => setSelected(i)}
            >
              <span className="ltr">{String.fromCharCode(65 + i)}</span>
              <span>{option}</span>
              {isWrong && (
                <span className="ic">
                  <X size={18} aria-hidden="true" />
                </span>
              )}
            </button>
          )
        })}
      </div>
      {wrong !== null ? (
        <div className="grid gap-2">
          <WrongBox explanation={block.explanation} />
          <button
            type="button"
            className="btn w"
            onClick={() => {
              setSelected(null)
              setWrong(null)
            }}
          >
            Try again
          </button>
        </div>
      ) : (
        <button type="button" className="btn w" disabled={selected === null} onClick={check}>
          Check answer
        </button>
      )}
    </div>
  )
}

function FillBlankBody({
  block,
  onSolved,
}: {
  block: Extract<QuizBlock, { quizType: 'fill_blank' }>
  onSolved: (correct: boolean) => void
}) {
  const parts = block.question.split('[blank]')
  const [values, setValues] = useState<string[]>(() => block.answers.map(() => ''))
  const [wrong, setWrong] = useState(false)

  const normalize = (value: string) => value.trim().toLowerCase().replace(/[.,!?]/g, '')

  function check() {
    const allCorrect = block.answers.every(
      (answer, i) => normalize(values[i] ?? '') === normalize(answer),
    )
    if (allCorrect) onSolved(true)
    else setWrong(true)
  }

  return (
    <div className="grid gap-3">
      <CardShell label="Fill in the blanks" icon={<PenLine size={14} />}>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-3 text-[16px] font-semibold leading-relaxed">
          {parts.map((part, i) => (
            <span key={i} className="inline-flex flex-wrap items-center gap-2">
              {part}
              {i < block.answers.length && (
                <input
                  className="h-10 w-32 rounded-jf-sm border-2 border-line bg-paper-50 px-2 text-center text-[14px] font-bold text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-mint-300"
                  value={values[i] ?? ''}
                  disabled={wrong}
                  aria-label={`Blank ${i + 1}`}
                  placeholder="____"
                  onChange={(event) => {
                    const next = [...values]
                    next[i] = event.target.value
                    setValues(next)
                  }}
                />
              )}
            </span>
          ))}
        </div>
      </CardShell>

      {wrong && <WrongBox explanation={block.explanation} />}

      {wrong ? (
        <button type="button" className="btn w" onClick={() => setWrong(false)}>
          Try again
        </button>
      ) : (
        <button
          type="button"
          className="btn w"
          disabled={values.some((value) => !value.trim())}
          onClick={check}
        >
          Check answer
        </button>
      )}
    </div>
  )
}

function DragDropBody({
  block,
  onSolved,
}: {
  block: Extract<QuizBlock, { quizType: 'drag_drop' }>
  onSolved: (correct: boolean) => void
}) {
  const [matched, setMatched] = useState<Record<string, string>>({})
  const [selected, setSelected] = useState<string | null>(null)
  const [wrong, setWrong] = useState(false)

  const items = block.pairs.map((pair) => pair.item)
  const targets = block.pairs.map((pair) => pair.match)
  const pool = items.filter((item) => !matched[item])

  function placeOn(target: string) {
    if (!selected) return
    const next: Record<string, string> = {}
    Object.entries(matched).forEach(([item, slot]) => {
      if (slot !== target && item !== selected) next[item] = slot
    })
    next[selected] = target
    setMatched(next)
    setSelected(null)
  }

  function clearSlot(target: string) {
    const next: Record<string, string> = {}
    Object.entries(matched).forEach(([item, slot]) => {
      if (slot !== target) next[item] = slot
    })
    setMatched(next)
  }

  function check() {
    const allCorrect = block.pairs.every((pair) => matched[pair.item] === pair.match)
    if (allCorrect) onSolved(true)
    else setWrong(true)
  }

  const allPlaced = items.every((item) => matched[item])

  return (
    <div className="grid gap-3">
      <CardShell label="Match the pairs" icon={<ListChecks size={14} />}>
        <RichText content={block.question} />
        {!wrong && (
          <p className="mt-2 text-[12px] font-bold text-ink-600">
            Tap an item, then tap its match.
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {pool.length === 0 ? (
            <span className="text-[12px] font-bold text-ink-600">All items placed.</span>
          ) : (
            pool.map((item, idx) => {
              const active = selected === item
              return (
                <button
                  key={item}
                  type="button"
                  className="rounded-jf-sm border-2 border-line px-3 py-2 text-[13px] font-extrabold"
                  style={{
                    background: active
                      ? 'var(--pk-butter-300)'
                      : CARD_TONES[idx % CARD_TONES.length],
                    boxShadow: active
                      ? '0 0 0 3px var(--pk-coral-300)'
                      : '0 3px 0 var(--pk-line)',
                    transform: active ? 'translateY(2px)' : undefined,
                  }}
                  aria-pressed={active}
                  onClick={() => setSelected(active ? null : item)}
                >
                  {item}
                </button>
              )
            })
          )}
        </div>
      </CardShell>

      <div className="grid gap-2">
        {targets.map((target) => {
          const placedItem = Object.keys(matched).find((item) => matched[item] === target)
          return (
            <button
              key={target}
              type="button"
              className="flex min-h-[56px] items-center justify-between gap-3 rounded-jf-md border-2 border-line px-3 py-2 text-left"
              style={{
                background: placedItem ? 'var(--pk-mint-100)' : 'var(--pk-paper-50)',
                borderStyle: placedItem ? 'solid' : 'dashed',
              }}
              onClick={() => {
                if (placedItem) clearSlot(target)
                else placeOn(target)
              }}
            >
              <span className="flex-1 text-[13px] font-bold">
                {placedItem ?? (selected ? `Place “${selected}” here` : 'Tap to place')}
              </span>
              <span
                className="pk-badge flex-none"
                style={{ background: 'var(--pk-cream-200)' }}
              >
                {target}
              </span>
            </button>
          )
        })}
      </div>

      {wrong && <WrongBox explanation={block.explanation} />}

      {wrong ? (
        <button type="button" className="btn w" onClick={() => setWrong(false)}>
          Try again
        </button>
      ) : (
        <button type="button" className="btn w" disabled={!allPlaced} onClick={check}>
          Check pairs
        </button>
      )}
    </div>
  )
}

function QuizView({
  block,
  coins,
  result,
  onQuizComplete,
  onSpend,
}: {
  block: QuizBlock
  coins: number
  result?: QuizResult
  onQuizComplete: (id: string, result: QuizResult) => void
  onSpend: (amount: number) => void
}) {
  const [hintShown, setHintShown] = useState(false)
  const [hintUsed, setHintUsed] = useState(false)
  const [eliminated, setEliminated] = useState<number | null>(null)

  if (result?.done) {
    return <CompletedQuiz block={block} result={result} />
  }

  function useHint() {
    if (hintUsed || coins < HINT_COST) return
    onSpend(HINT_COST)
    setHintUsed(true)
    setHintShown(true)
    if (block.quizType === 'mcq') {
      const candidates = block.options
        .map((_, i) => i)
        .filter((i) => i !== block.correctIndex && i !== eliminated)
      if (candidates[0] !== undefined) setEliminated(candidates[0])
    }
  }

  function useReveal() {
    if (coins < REVEAL_COST) return
    onSpend(REVEAL_COST)
    onQuizComplete(block.id, { done: true, correct: false, usedHelp: true })
  }

  function solved(correct: boolean) {
    onQuizComplete(block.id, { done: true, correct, usedHelp: hintUsed })
  }

  return (
    <div className="grid gap-3">
      {block.quizType === 'mcq' && (
        <CardShell label="Knowledge check" icon={<Brain size={14} />}>
          <RichText content={block.question} />
        </CardShell>
      )}

      {block.quizType === 'mcq' && (
        <McqBody block={block} eliminated={eliminated} onSolved={solved} />
      )}
      {block.quizType === 'fill_blank' && <FillBlankBody block={block} onSolved={solved} />}
      {block.quizType === 'drag_drop' && <DragDropBody block={block} onSolved={solved} />}

      {hintShown && (
        <div
          className="flex items-start gap-2 rounded-jf-md p-3 text-[13px] font-bold"
          style={{ background: 'var(--pk-butter-300)' }}
        >
          <Lightbulb size={15} className="mt-0.5 flex-none" aria-hidden="true" />
          <span>{block.hint ?? 'Re-read the question carefully.'}</span>
        </div>
      )}

      <div className="rounded-jf-lg p-3" style={{ background: 'var(--pk-cream-100)' }}>
        <p className="lab mb-2">Need a hand?</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className={chipButtonClass(hintUsed || coins < HINT_COST)}
            disabled={hintUsed || coins < HINT_COST}
            aria-label={hintUsed ? 'Hint used' : `Get a hint for ${HINT_COST} gems`}
            onClick={useHint}
          >
            <Lightbulb size={13} aria-hidden="true" />
            {hintUsed ? (
              'Hint used'
            ) : (
              <>
                Hint · {HINT_COST} <CoinIcon size={12} />
              </>
            )}
          </button>
          <button
            type="button"
            className={chipButtonClass(coins < REVEAL_COST)}
            disabled={coins < REVEAL_COST}
            aria-label={`Reveal the answer for ${REVEAL_COST} gems`}
            onClick={useReveal}
          >
            <Unlock size={13} aria-hidden="true" />
            Reveal · {REVEAL_COST} <CoinIcon size={12} />
          </button>
        </div>
      </div>
    </div>
  )
}

function FlashcardBody({
  block,
  done,
  onAllFlipped,
}: {
  block: Extract<LessonBlock, { type: 'flashcard' }>
  done: boolean
  onAllFlipped: () => void
}) {
  const [flipped, setFlipped] = useState<Record<number, boolean>>({})
  const flippedCount = block.cards.filter((_, i) => flipped[i]).length
  const allFlipped = done || flippedCount === block.cards.length

  function flip(index: number) {
    if (done) return
    const next = { ...flipped, [index]: !flipped[index] }
    setFlipped(next)
    const count = block.cards.filter((_, i) => next[i]).length
    if (count === block.cards.length) onAllFlipped()
  }

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between">
        <p className="lab">Flashcards</p>
        <span
          className="pk-badge"
          style={{ background: allFlipped ? 'var(--pk-lime-300)' : 'var(--pk-cream-200)' }}
        >
          {allFlipped ? 'All flipped' : `${flippedCount} of ${block.cards.length} flipped`}
        </span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {block.cards.map((card, i) => {
          const isFlipped = Boolean(flipped[i]) || done
          const tone = CARD_TONES[i % CARD_TONES.length]
          return (
            <button
              key={i}
              type="button"
              className="rounded-jf-md border-2 border-line p-4 text-left shadow-lip transition-transform active:translate-y-[2px] active:shadow-none"
              style={{ background: isFlipped ? 'var(--pk-paper-50)' : tone }}
              aria-pressed={isFlipped}
              onClick={() => flip(i)}
            >
              <div className="flex items-center justify-between">
                <p className="lab">{isFlipped ? 'Answer' : 'Tap to flip'}</p>
                {isFlipped && (
                  <span
                    className="grid h-5 w-5 place-items-center rounded-full border-2 border-line"
                    style={{ background: 'var(--pk-mint-300)' }}
                    aria-hidden="true"
                  >
                    <Check size={11} />
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-[14px] font-bold leading-snug">
                {isFlipped ? card.back : card.front}
              </p>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function LessonBlockView({
  block,
  coins,
  result,
  onQuizComplete,
  onSpend,
}: {
  block: LessonBlock
  coins: number
  result?: QuizResult
  onQuizComplete: (id: string, result: QuizResult) => void
  onSpend: (amount: number) => void
}) {
  switch (block.type) {
    case 'intro':
      return (
        <CardShell tone="var(--pk-lime-300)">
          <span className="pk-badge" style={{ background: 'var(--pk-paper-50)' }}>
            Lesson intro
          </span>
          <h2 className="mt-2.5 text-[24px] leading-tight">{block.title}</h2>
          {block.body && <p className="mt-2 text-sm font-semibold">{block.body}</p>}
          <div className="mt-4 grid gap-2">
            {block.objectives.map((objective, i) => (
              <div
                key={i}
                className="flex items-start gap-2.5 rounded-jf-md p-3"
                style={{ background: 'var(--pk-paper-50)' }}
              >
                <span
                  className="grid h-6 w-6 flex-none place-items-center rounded-full border-2 border-line text-[11px] font-extrabold"
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                <p className="text-[14px] font-bold">{objective}</p>
              </div>
            ))}
          </div>
        </CardShell>
      )
    case 'text':
      return (
        <CardShell label={block.heading} icon={<BookOpen size={14} />}>
          <RichText content={block.content} />
        </CardShell>
      )
    case 'important':
      return (
        <CardShell
          label={block.title ?? 'Important'}
          tone="var(--pk-butter-300)"
          icon={<Lightbulb size={14} />}
        >
          <RichText content={block.content} />
        </CardShell>
      )
    case 'keyterm':
      return (
        <CardShell label="Key term" tone="var(--pk-sky-300)" icon={<Star size={14} />}>
          <p className="text-[19px] font-extrabold">{block.term}</p>
          <p
            className="mt-2 rounded-jf-md p-3 text-sm font-semibold"
            style={{ background: 'var(--pk-paper-50)' }}
          >
            {block.definition}
          </p>
        </CardShell>
      )
    case 'worked_example':
      return (
        <CardShell
          label={block.title ?? 'Worked example'}
          tone="var(--pk-mint-300)"
          icon={<PenLine size={14} />}
        >
          <div className="grid gap-2">
            {block.steps.map((step, i) => (
              <div
                key={i}
                className="flex items-start gap-2.5 rounded-jf-md p-3"
                style={{ background: 'var(--pk-paper-50)' }}
              >
                <span
                  className="grid h-6 w-6 flex-none place-items-center rounded-full border-2 border-line text-[11px] font-extrabold"
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <p className="lab">{step.label}</p>
                  <div className="mt-1">
                    <RichText content={step.content} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardShell>
      )
    case 'misconception':
      return (
        <div className="grid gap-2">
          <div
            className="rounded-jf-lg p-4"
            style={{ background: 'rgb(var(--rgb-coral-300) / 0.55)' }}
          >
            <p className="flex items-center gap-2 text-[13px] font-extrabold">
              <span
                className="grid h-6 w-6 flex-none place-items-center rounded-full border-2 border-line"
                style={{ background: 'var(--pk-paper-50)' }}
                aria-hidden="true"
              >
                <X size={13} />
              </span>
              Common trap
            </p>
            <p className="mt-1.5 text-sm font-semibold">{block.wrong}</p>
          </div>
          <div className="rounded-jf-lg p-4" style={{ background: 'var(--pk-mint-100)' }}>
            <p className="flex items-center gap-2 text-[13px] font-extrabold">
              <span
                className="grid h-6 w-6 flex-none place-items-center rounded-full border-2 border-line"
                style={{ background: 'var(--pk-paper-50)' }}
                aria-hidden="true"
              >
                <Check size={13} />
              </span>
              The fix
            </p>
            <p className="mt-1.5 text-sm font-semibold">{block.right}</p>
          </div>
        </div>
      )
    case 'summary':
      return (
        <CardShell label="Summary" tone="var(--pk-lime-300)" icon={<Star size={14} />}>
          <div className="grid gap-2">
            {block.points.map((point, i) => (
              <p key={i} className="flex items-start gap-2 text-sm font-bold">
                <span
                  className="mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full border-2 border-line"
                  style={{ background: 'var(--pk-paper-50)' }}
                  aria-hidden="true"
                >
                  <Check size={11} />
                </span>
                {point}
              </p>
            ))}
          </div>
        </CardShell>
      )
    case 'flashcard':
      return (
        <FlashcardBody
          block={block}
          done={Boolean(result?.done)}
          onAllFlipped={() =>
            onQuizComplete(block.id, { done: true, correct: true, usedHelp: false })
          }
        />
      )
    case 'quiz':
      return (
        <QuizView
          block={block}
          coins={coins}
          result={result}
          onQuizComplete={onQuizComplete}
          onSpend={onSpend}
        />
      )
    default:
      return null
  }
}
