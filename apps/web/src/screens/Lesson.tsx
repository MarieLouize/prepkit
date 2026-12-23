import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button, Card, ProgressBar, StatTile, Sticker } from '../components/ui'
import { ArrowLeft, ArrowRight, Trophy, X } from '../components/icons'
import { LessonBlockView, type QuizResult } from '../components/LessonBlocks'
import { blocksForLesson, type LessonBlock } from '../data/lessonBlocks'
import type { LessonContent } from '../data/mock'
import { useAppStore } from '../state/appStore'
import { useAuthStore } from '../state/authStore'
import { api } from '../lib/api'
import { toast } from '../components/primitives'

function blockMeta(block: LessonBlock): { label: string; tone: string } {
  switch (block.type) {
    case 'intro':
      return { label: 'Intro', tone: 'var(--pk-lime-300)' }
    case 'text':
      return { label: 'Reading', tone: 'var(--pk-sky-300)' }
    case 'important':
      return { label: 'Important', tone: 'var(--pk-butter-300)' }
    case 'keyterm':
      return { label: 'Key term', tone: 'var(--pk-sky-300)' }
    case 'worked_example':
      return { label: 'Worked example', tone: 'var(--pk-mint-300)' }
    case 'misconception':
      return { label: 'Trap', tone: 'var(--pk-coral-300)' }
    case 'summary':
      return { label: 'Summary', tone: 'var(--pk-lime-300)' }
    case 'flashcard':
      return { label: 'Flashcards', tone: 'var(--pk-lilac-300)' }
    case 'quiz':
      return {
        label:
          block.quizType === 'mcq'
            ? 'Quiz · MCQ'
            : block.quizType === 'fill_blank'
              ? 'Quiz · Fill in'
              : 'Quiz · Match',
        tone: 'var(--pk-mint-300)',
      }
  }
}

export default function Lesson({
  lesson,
  onBack,
  onBackToPath,
  onNextTopic,
}: {
  lesson: LessonContent
  onBack: () => void
  onBackToPath?: () => void
  onNextTopic?: () => void
}) {
  const [params] = useSearchParams()
  const part = Math.max(0, Number(params.get('part') ?? '0') || 0)
  const { title, blocks } = blocksForLesson(lesson.id, part)

  const coins = useAppStore((state) => state.coins)
  const addCoins = useAppStore((state) => state.addCoins)
  const addXp = useAppStore((state) => state.addXp)
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo

  const [index, setIndex] = useState(0)
  const [finished, setFinished] = useState(false)
  const [results, setResults] = useState<Record<string, QuizResult>>({})
  const [xpEarned, setXpEarned] = useState(0)

  const current = blocks[index]
  const correctQuizzes = blocks.filter(
    (block) => block.type === 'quiz' && results[block.id]?.correct,
  ).length

  if (!current) return null

  const interactive = current.type === 'quiz' || current.type === 'flashcard'
  const done = !interactive || Boolean(results[current.id]?.done)
  const progress = ((index + 1) / blocks.length) * 100
  const meta = blockMeta(current)

  function onQuizComplete(id: string, result: QuizResult) {
    setResults((prev) => ({ ...prev, [id]: result }))
  }

  function onSpend(amount: number) {
    if (!realUser) {
      addCoins(-amount)
      return
    }
    const reason = amount >= 15 ? 'reveal' : 'hint'
    void api.gems
      .spend({ reason, refId: `lesson:${lesson.id}:${current?.id ?? 'block'}:${Date.now()}` })
      .then(() => addCoins(-amount))
      .catch((error) => {
        toast.error(error instanceof Error ? error.message : 'Could not use gems')
      })
  }

  function finish() {
    if (finished) return
    const xp = 20 + correctQuizzes * 10
    setXpEarned(xp)
    addXp(xp)
    setFinished(true)
  }

  function handleNext() {
    if (!done) return
    if (index + 1 < blocks.length) setIndex(index + 1)
    else finish()
  }

  function handlePrev() {
    if (index > 0) setIndex(index - 1)
  }

  if (finished) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-6 lg:max-w-2xl lg:px-8">
        <section
          className="relative p-6 text-center"
          style={{ background: 'var(--pk-lime-300)', borderRadius: 'var(--pk-r-xl)' }}
        >
          <div
            className="mx-auto grid h-16 w-16 place-items-center rounded-full border-2 border-line"
            style={{ background: 'var(--pk-paper-50)' }}
          >
            <Trophy size={30} aria-hidden="true" />
          </div>
          <h1 className="mt-3 text-[28px]">Lesson complete!</h1>
          <p className="mt-1 text-sm font-bold text-ink-900/70">{title}</p>
          <Sticker tone="butter" width={92} rotate={9} className="absolute -right-2 -top-3">
            +{xpEarned} XP
          </Sticker>
        </section>

        <div className="grid grid-cols-3 gap-3">
          <StatTile label="XP" value={`+${xpEarned}`} hint="earned" tone="lime" />
          <StatTile label="Blocks" value={blocks.length} hint="completed" tone="mint" />
          <StatTile label="Quizzes" value={correctQuizzes} hint="correct" tone="sky" />
        </div>

        <Card>
          <p className="lab">What next</p>
          <p className="mt-1 text-sm font-bold text-ink-600">
            {onNextTopic
              ? 'Move on to the next topic on your path, or head back to the map.'
              : 'You’ve reached the end of this path. Go back and review, or try a mock.'}
          </p>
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
            onClick={onBackToPath ?? onBack}
          >
            Back to path
          </Button>
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col lg:max-w-2xl">
      <header className="sticky top-0 z-10 border-b border-cream-200 bg-cream-100/95 px-5 py-3 backdrop-blur lg:px-8">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            className="pk-icon-btn flex-none"
            aria-label="Exit lesson"
            onClick={onBack}
          >
            <X size={19} aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-extrabold leading-tight">{title}</p>
            <p className="text-[11px] font-bold text-ink-600">{lesson.topic}</p>
          </div>
          <span className="cur flex-none">
            {index + 1}/{blocks.length}
          </span>
        </div>
        <div className="mt-2.5 flex items-center gap-2">
          <span className="pk-badge flex-none" style={{ background: meta.tone }}>
            {meta.label}
          </span>
          <div className="min-w-0 flex-1">
            <ProgressBar value={progress} label="Lesson progress" />
          </div>
        </div>
      </header>

      <div key={current.id} className="pk-block-in flex flex-1 flex-col gap-4 px-5 py-4 lg:px-8">
        <LessonBlockView
          block={current}
          coins={coins}
          result={results[current.id]}
          onQuizComplete={onQuizComplete}
          onSpend={onSpend}
        />
      </div>

      <footer
        className="sticky bottom-0 z-10 border-t border-cream-200 bg-cream-100/95 px-5 py-3 backdrop-blur lg:px-8"
        style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom, 0px))' }}
      >
        {!done && (
          <p className="mb-2 text-center text-[11px] font-bold text-ink-600">
            Finish this block to continue.
          </p>
        )}
        <div className="flex items-center gap-2">
          {index > 0 && (
            <button
              type="button"
              className="pk-icon-btn flex-none"
              aria-label="Previous block"
              onClick={handlePrev}
            >
              <ArrowLeft size={19} aria-hidden="true" />
            </button>
          )}
          <Button className="min-w-0 flex-1" disabled={!done} onClick={handleNext}>
            {index + 1 >= blocks.length ? 'Finish lesson' : 'Continue'}
          </Button>
        </div>
      </footer>
    </main>
  )
}
