import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Button, Card, ProgressBar, StatTile, Sticker } from '../components/ui'
import { ErrorState } from '../components/primitives'
import RichText from '../components/RichText'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Frown,
  ListChecks,
  Meh,
  RefreshCw,
  Smile,
  Trophy,
  type LucideIcon,
} from '../components/icons'
import { deckForTopic } from '../data/flashcards'
import { topicFromSlug } from '../data/mock'
import { findTopicAnywhere, isAuthored } from '../data/syllabus'
import { useAppStore } from '../state/appStore'
import { useAuthStore } from '../state/authStore'
import { api } from '../lib/api'

type Rating = 'easy' | 'medium' | 'hard'

const CARD_TONES = [
  'var(--pk-mint-100)',
  'var(--pk-sky-300)',
  'var(--pk-butter-300)',
  'var(--pk-lilac-300)',
]

const RATING_META: Record<Rating, { label: string; Icon: LucideIcon; tone: string }> = {
  hard: { label: 'Hard', Icon: Frown, tone: 'var(--pk-coral-300)' },
  medium: { label: 'Medium', Icon: Meh, tone: 'var(--pk-butter-300)' },
  easy: { label: 'Easy', Icon: Smile, tone: 'var(--pk-mint-300)' },
}

function RatingButton({
  rating,
  active,
  onClick,
}: {
  rating: Rating
  active: boolean
  onClick: () => void
}) {
  const { label, Icon, tone } = RATING_META[rating]
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className="flex flex-col items-center gap-1.5 rounded-jf-lg border-2 border-line px-2 py-3"
      style={{
        background: active ? tone : 'var(--pk-paper-50)',
        boxShadow: active ? 'none' : '0 3px 0 var(--pk-line)',
        transform: active ? 'translateY(2px)' : undefined,
      }}
    >
      <span
        className="grid h-9 w-9 place-items-center rounded-full border-2 border-line"
        style={{ background: active ? 'var(--pk-paper-50)' : tone }}
        aria-hidden="true"
      >
        <Icon size={18} />
      </span>
      <span className="text-[12px] font-extrabold">{label}</span>
    </button>
  )
}

export default function Flashcards() {
  const navigate = useNavigate()
  const { topicId } = useParams()
  const [searchParams] = useSearchParams()
  const requestedCards = Number(searchParams.get('count'))
  const cardCount = [5, 10, 20, 50].includes(requestedCards) ? requestedCards : 10
  const slug = topicId ?? 'cell-biology'
  const resolved = findTopicAnywhere(slug)
  const topic = resolved?.topic.topic ?? topicFromSlug(slug)
  const authored = resolved ? isAuthored(resolved.meta.code) : false
  const addXp = useAppStore((state) => state.addXp)
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const backTo = realUser
    ? '/learn'
    : authored && resolved
      ? `/learn/${resolved.meta.slug}?topic=${slug}`
      : '/practice'
  const topicQuery = useQuery({
    queryKey: ['topic', slug],
    queryFn: () => api.content.topic(slug),
    enabled: realUser,
  })
  const questionsQuery = useQuery({
    queryKey: ['practice', 'flashcards', slug, cardCount],
    queryFn: () =>
      api.practice.questions({
        subject: topicQuery.data!.subject,
        topicId: slug,
        count: cardCount,
      }),
    enabled: realUser && Boolean(topicQuery.data?.subject),
  })
  const remoteDeck = useMemo(() => {
    if (!realUser) return null
    const questions = questionsQuery.data ?? []
    return {
      id: `remote-${slug}`,
      title: `${topicQuery.data?.title ?? slug} flashcards`,
      cards: questions.map((question, i) => {
        const answerText = question.options[question.answer] ?? ''
        return {
          id: question.id,
          frontTitle: `Question ${i + 1}`,
          frontText: question.stem,
          backTitle: 'Answer',
          backText: `**${question.answer}. ${answerText}**\n\n${question.explanation ?? ''}`,
        }
      }),
    }
  }, [questionsQuery.data, realUser, slug, topicQuery.data?.title])
  const deck = realUser
    ? (remoteDeck ?? { id: 'loading', title: 'Loading', cards: [] })
    : deckForTopic(topic)
  const displayTopic = realUser ? (topicQuery.data?.title ?? slug) : topic

  const [cards, setCards] = useState(deck.cards)
  const [view, setView] = useState<'single' | 'list'>('single')
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [ratings, setRatings] = useState<Record<string, Rating>>({})
  const [finished, setFinished] = useState(false)
  const [xpEarned, setXpEarned] = useState(0)
  const [openCard, setOpenCard] = useState<string | null>(null)

  useEffect(() => {
    setCards(deck.cards)
    setIndex(0)
    setFlipped(false)
    setRatings({})
    setFinished(false)
    setOpenCard(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic, deck.id])

  if (realUser && (topicQuery.isLoading || questionsQuery.isLoading)) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
        <Card>
          <p className="text-sm font-bold text-ink-600">Loading flashcards…</p>
        </Card>
      </main>
    )
  }
  if (realUser && (topicQuery.isError || questionsQuery.isError)) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
        <Card>
          <ErrorState
            title="Could not load these flashcards"
            description="Check your connection and try again."
            onRetry={() => {
              void topicQuery.refetch()
              void questionsQuery.refetch()
            }}
          />
        </Card>
      </main>
    )
  }
  if (realUser && cards.length === 0) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
        <Card>
          <ErrorState
            title="No flashcards yet"
            description="This topic does not have practice questions yet."
            onRetry={() => navigate('/practice')}
          />
        </Card>
      </main>
    )
  }

  const total = cards.length
  const current = cards[index]
  const mastered = cards.filter((card) => ratings[card.id] === 'easy').length
  const hardCount = cards.filter((card) => ratings[card.id] === 'hard').length
  const learning = total - mastered

  function finish(finalRatings: Record<string, Rating> = ratings) {
    if (finished) return
    const easy = cards.filter((card) => finalRatings[card.id] === 'easy').length
    const xp = 20 + easy * 5
    setXpEarned(xp)
    addXp(xp)
    setFinished(true)
  }

  function rate(rating: Rating) {
    if (!current) return
    const nextRatings = { ...ratings, [current.id]: rating }
    setRatings(nextRatings)
    if (index + 1 < cards.length) {
      setIndex(index + 1)
      setFlipped(false)
    } else {
      finish(nextRatings)
    }
  }

  function next() {
    if (index + 1 < cards.length) {
      setIndex(index + 1)
      setFlipped(false)
    } else {
      finish()
    }
  }

  function prev() {
    if (index > 0) {
      setIndex(index - 1)
      setFlipped(false)
    }
  }

  function shuffle() {
    const shuffled = [...cards]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      const a = shuffled[i]!
      shuffled[i] = shuffled[j]!
      shuffled[j] = a
    }
    setCards(shuffled)
    setIndex(0)
    setFlipped(false)
    setOpenCard(null)
  }

  useEffect(() => {
    if (finished || view !== 'single') return
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) return
      if (
        event.code === 'Space' &&
        !(target && target.closest('button, [role="button"]'))
      ) {
        event.preventDefault()
        setFlipped((value) => !value)
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        prev()
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        next()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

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
          <h1 className="mt-3 text-[28px]">Deck complete!</h1>
          <p className="mt-1 text-sm font-bold text-ink-900/70">{deck.title}</p>
          <Sticker tone="butter" width={92} rotate={9} className="absolute -right-2 -top-3">
            +{xpEarned} XP
          </Sticker>
        </section>

        <div className="grid grid-cols-3 gap-3">
          <StatTile label="XP" value={`+${xpEarned}`} hint="earned" tone="lime" />
          <StatTile label="Mastered" value={mastered} hint="easy" tone="mint" />
          <StatTile label="Hard" value={hardCount} hint="to revisit" tone="butter" />
        </div>

        <div className="grid gap-2">
          <Button block onClick={() => navigate(`/quiz/${slug}`)}>
            Take the quiz
          </Button>
          <Button block variant="neutral" onClick={() => navigate(backTo)}>
            Back to topic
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
            aria-label="Back"
            onClick={() => navigate(backTo)}
          >
            <ArrowLeft size={19} aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-extrabold leading-tight">{deck.title}</p>
            <p className="text-[11px] font-bold text-ink-600">{displayTopic}</p>
          </div>
          <button
            type="button"
            className="pk-icon-btn flex-none"
            aria-label="Shuffle deck"
            onClick={shuffle}
          >
            <RefreshCw size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-2.5 flex items-center gap-2">
          <div className="flex flex-none rounded-full border-2 border-line bg-paper-50 p-0.5">
            <button
              type="button"
              aria-pressed={view === 'single'}
              onClick={() => setView('single')}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                view === 'single' ? 'bg-ink-900 text-paper-50' : 'text-ink-600'
              }`}
            >
              <BookOpen size={13} aria-hidden="true" /> Card
            </button>
            <button
              type="button"
              aria-pressed={view === 'list'}
              onClick={() => setView('list')}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                view === 'list' ? 'bg-ink-900 text-paper-50' : 'text-ink-600'
              }`}
            >
              <ListChecks size={13} aria-hidden="true" /> List
            </button>
          </div>
          <div className="min-w-0 flex-1">
            <ProgressBar
              value={total ? ((index + 1) / total) * 100 : 0}
              label="Deck progress"
            />
          </div>
          <span className="cur flex-none">
            {total ? index + 1 : 0}/{total}
          </span>
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-4 px-5 py-4 lg:px-8">
        <div className="grid grid-cols-3 gap-3">
          <StatTile label="Total" value={total} hint="cards" tone="sky" />
          <StatTile label="Mastered" value={mastered} hint="easy" tone="lime" />
          <StatTile label="Learning" value={learning} hint="to do" tone="butter" />
        </div>

        {view === 'single' && current && (
          <div key={current.id} className="pk-block-in flex flex-col gap-3">
            <div
              role="button"
              tabIndex={0}
              aria-label={flipped ? 'Hide answer' : 'Reveal answer'}
              onClick={() => setFlipped((value) => !value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  setFlipped((value) => !value)
                }
              }}
              className="pk-flip h-[320px] w-full cursor-pointer select-none rounded-jf-xl outline-none focus-visible:ring-2 focus-visible:ring-mint-300 focus-visible:ring-offset-2 active:scale-[0.99]"
            >
              <div className={`pk-flip-inner ${flipped ? 'is-flipped' : ''}`}>
                <div
                  className="pk-flip-face flex flex-col justify-between rounded-jf-xl border-2 border-line p-5 shadow-lip"
                  style={{ background: CARD_TONES[index % CARD_TONES.length] }}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="pk-badge"
                      style={{ background: 'var(--pk-paper-50)' }}
                    >
                      Prompt
                    </span>
                    <span className="lab">Card {index + 1}</span>
                  </div>
                  <div>
                    <p className="lab">{current.frontTitle}</p>
                    <p className="mt-1 text-[20px] font-extrabold leading-snug">
                      {current.frontText}
                    </p>
                  </div>
                  <p className="flex items-center gap-1.5 text-[11px] font-bold text-ink-600">
                    <RefreshCw size={12} aria-hidden="true" /> Tap to flip
                  </p>
                </div>

                <div className="pk-flip-face pk-flip-back flex flex-col justify-between rounded-jf-xl border-2 border-line bg-paper-50 p-5 shadow-lip">
                  <div className="flex items-center justify-between">
                    <span
                      className="pk-badge"
                      style={{ background: 'var(--pk-mint-300)' }}
                    >
                      Answer
                    </span>
                    <span className="lab">Card {index + 1}</span>
                  </div>
                  <div className="min-h-0 overflow-y-auto pr-1">
                    <p className="lab">{current.backTitle}</p>
                    <div className="mt-1">
                      <RichText content={current.backText} />
                    </div>
                  </div>
                  <p className="flex items-center gap-1.5 text-[11px] font-bold text-ink-600">
                    <RefreshCw size={12} aria-hidden="true" /> Tap to flip back
                  </p>
                </div>
              </div>
            </div>

            {flipped && (
              <div>
                <p className="lab mb-2">How well did you know it?</p>
                <div className="grid grid-cols-3 gap-2">
                  {(['hard', 'medium', 'easy'] as Rating[]).map((rating) => (
                    <RatingButton
                      key={rating}
                      rating={rating}
                      active={ratings[current.id] === rating}
                      onClick={() => rate(rating)}
                    />
                  ))}
                </div>
                <p className="mt-2 text-center text-[11px] font-bold text-ink-600">
                  Hard cards are marked to revisit.
                </p>
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                className="pk-icon-btn flex-none"
                aria-label="Previous card"
                disabled={index === 0}
                style={index === 0 ? { opacity: 0.4, cursor: 'not-allowed' } : undefined}
                onClick={prev}
              >
                <ArrowLeft size={19} aria-hidden="true" />
              </button>
              <Button
                className="min-w-0 flex-1"
                variant="neutral"
                onClick={() => setFlipped((value) => !value)}
              >
                {flipped ? 'Hide answer' : 'Flip card'}
              </Button>
              <Button className="min-w-0 flex-1" onClick={next}>
                {index + 1 >= total ? (
                  'Finish'
                ) : (
                  <>
                    Next <ArrowRight size={16} aria-hidden="true" />
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {view === 'list' && (
          <div className="grid gap-2">
            {cards.map((card, i) => {
              const isOpen = openCard === card.id
              const rating = ratings[card.id]
              const meta = rating ? RATING_META[rating] : null
              return (
                <button
                  key={card.id}
                  type="button"
                  className="rounded-jf-lg border-2 border-line p-4 text-left"
                  style={{
                    background: isOpen
                      ? 'var(--pk-paper-50)'
                      : CARD_TONES[i % CARD_TONES.length],
                    boxShadow: isOpen ? 'var(--pk-soft)' : '0 3px 0 var(--pk-line)',
                  }}
                  aria-expanded={isOpen}
                  onClick={() => setOpenCard(isOpen ? null : card.id)}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className="grid h-9 w-9 flex-none place-items-center rounded-full border-2 border-line text-[13px] font-extrabold"
                      style={{
                        background: isOpen ? 'var(--pk-cream-200)' : 'var(--pk-paper-50)',
                      }}
                      aria-hidden="true"
                    >
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="lab">
                          {isOpen ? card.backTitle : card.frontTitle}
                        </span>
                        {meta && (
                          <span
                            className="pk-badge flex-none"
                            style={{ background: meta.tone }}
                          >
                            {meta.label}
                          </span>
                        )}
                      </div>
                      {isOpen ? (
                        <div className="mt-1.5">
                          <RichText content={card.backText} />
                        </div>
                      ) : (
                        <p className="mt-1 text-[15px] font-bold leading-snug">
                          {card.frontText}
                        </p>
                      )}
                      <p className="mt-1.5 text-[11px] font-bold text-ink-600">
                        {isOpen ? 'Tap to hide answer' : 'Tap to reveal answer'}
                      </p>
                    </div>
                    <ChevronDown
                      size={18}
                      aria-hidden="true"
                      className="mt-1 flex-none"
                      style={{
                        transform: isOpen ? 'rotate(180deg)' : undefined,
                        transition: 'transform 200ms',
                      }}
                    />
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </main>
  )
}
