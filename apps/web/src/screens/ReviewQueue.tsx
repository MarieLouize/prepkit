import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { BackLink, Button, Card, ProgressBar, Sticker, XpIcon } from '../components/ui'
import { EmptyState, ErrorState, SegmentedControl, toast } from '../components/primitives'
import { Check } from '../components/icons'
import { reviewQueue } from '../data/mock'
import { api, type ReviewQuestion } from '../lib/api'
import { relativeTime } from '../lib/time'
import { useAppStore } from '../state/appStore'
import { useAuthStore } from '../state/authStore'

interface QueueCard {
  key: string
  questionId: string
  kind: 'review' | 'srs'
  topic: string
  dueLabel: string
  dueToday: boolean
  question: ReviewQuestion
}

export default function ReviewQueue({ onBack }: { onBack: () => void }) {
  const addXp = useAppStore((state) => state.addXp)
  const addCoins = useAppStore((state) => state.addCoins)
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const queryClient = useQueryClient()

  const [localCards, setLocalCards] = useState(reviewQueue)
  const [openId, setOpenId] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'today'>('all')
  const [cleared, setCleared] = useState<Set<string>>(new Set())
  const [submittingId, setSubmittingId] = useState<string | null>(null)

  const reviewQuery = useQuery({
    queryKey: ['review'],
    queryFn: api.review.get,
    enabled: realUser,
  })

  const remoteCards = useMemo<QueueCard[]>(() => {
    const data = reviewQuery.data
    if (!data) return []
    const cards: QueueCard[] = []
    for (const item of data.reviewItems) {
      if (!item.question) continue
      cards.push({
        key: `review:${item.questionId}`,
        questionId: item.questionId,
        kind: 'review',
        topic: item.topicId,
        dueLabel: relativeTime(Date.parse(item.lastWrongAt)),
        dueToday: true,
        question: item.question,
      })
    }
    const now = Date.now()
    for (const card of data.srsCards) {
      if (!card.question) continue
      const dueMs = Date.parse(card.dueAt)
      cards.push({
        key: `srs:${card.questionId}`,
        questionId: card.questionId,
        kind: 'srs',
        topic: card.topicId,
        dueLabel: dueMs <= now ? 'Due now' : relativeTime(dueMs),
        dueToday: dueMs <= now,
        question: card.question,
      })
    }
    return cards
  }, [reviewQuery.data])

  const totalCount = realUser ? remoteCards.length : reviewQueue.length
  const visibleCards: Array<{
    key: string
    topic: string
    dueLabel: string
    dueToday: boolean
    question: { stem: string; options: Record<string, string>; answer: string; explanation?: string | null }
  }> = realUser
    ? remoteCards.filter((card) => !cleared.has(card.key))
    : localCards.map((card) => ({
        key: card.id,
        topic: card.topic,
        dueLabel: card.due,
        dueToday: card.due === 'Due today',
        question: card.question,
      }))

  const reviewed = Math.max(0, totalCount - visibleCards.length)
  const progress = (reviewed / Math.max(1, totalCount)) * 100
  const filtered = filter === 'today' ? visibleCards.filter((card) => card.dueToday) : visibleCards

  async function remember(cardKey: string) {
    if (!realUser) {
      addXp(10)
      toast.success('Card cleared · +10 XP')
      setLocalCards((prev) => prev.filter((card) => card.id !== cardKey))
      setOpenId(null)
      return
    }
    const remote = remoteCards.find((card) => card.key === cardKey)
    if (!remote || submittingId) return
    setSubmittingId(cardKey)
    try {
      const response = await api.attempts.sync([
        {
          clientId: `review:${remote.kind}:${remote.questionId}:${Date.now()}`,
          questionId: remote.questionId,
          chosen: remote.question.answer,
          mode: remote.kind === 'srs' ? 'srs' : 'review',
          answeredAt: new Date().toISOString(),
        },
      ])
      if (response.xpGained > 0) addXp(response.xpGained)
      if (response.gemsGained > 0) addCoins(response.gemsGained)
      setCleared((prev) => new Set(prev).add(cardKey))
      setOpenId(null)
      toast.success(
        `Card cleared${response.xpGained > 0 ? ` · +${response.xpGained} XP` : ''}`,
      )
      void queryClient.invalidateQueries({ queryKey: ['review'] })
      void queryClient.invalidateQueries({ queryKey: ['progress'] })
      void queryClient.invalidateQueries({ queryKey: ['me'] })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not clear this card')
    } finally {
      setSubmittingId(null)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-4xl lg:px-8">
      <BackLink label="Progress" onClick={onBack} />

      <div>
        <p className="lab">Spaced review</p>
        <h1 className="mt-1 text-[28px]">Review queue</h1>
        <p className="mt-1 text-sm font-bold text-ink-600">
          {visibleCards.length} {visibleCards.length === 1 ? 'card' : 'cards'} left · keeps mastery from fading
        </p>
      </div>

      {realUser && reviewQuery.isLoading && (
        <Card>
          <p className="text-sm font-bold text-ink-600">Loading your review queue…</p>
        </Card>
      )}

      {realUser && reviewQuery.isError && (
        <Card>
          <ErrorState
            title="Could not load your review queue"
            description="Check your connection and try again."
            onRetry={() => void reviewQuery.refetch()}
          />
        </Card>
      )}

      {!(realUser && (reviewQuery.isLoading || reviewQuery.isError)) && (
        <>
          <Card className="relative">
            <div className="flex items-center justify-between">
              <span className="lab">Progress</span>
              <span className="text-sm font-extrabold text-ink-600">
                {reviewed} of {totalCount} cleared
              </span>
            </div>
            <div className="mt-2">
              <ProgressBar value={progress} label="Review progress" />
            </div>
            <Sticker tone="mint" width={74} rotate={8} className="absolute -right-2 -top-3">
              +XP
            </Sticker>
          </Card>

          <SegmentedControl
            label="Filter review cards"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All due' },
              { value: 'today', label: 'Due today' },
            ]}
          />

          {visibleCards.length === 0 ? (
            <EmptyState
              icon={<Check size={26} aria-hidden="true" />}
              title="All caught up"
              description="Come back tomorrow for your next review."
              action={<Button onClick={onBack}>Back to progress</Button>}
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<Check size={26} aria-hidden="true" />}
              title="Nothing due today"
              description="Switch to “All due” to see the rest of your queue."
            />
          ) : (
            <div className="grid gap-3 lg:grid-cols-2 lg:items-start">
            {filtered.map((card) => (
              <Card key={card.key}>
                <div className="flex items-center justify-between">
                  <span className="lab">{card.topic}</span>
                  <span className="pk-badge" style={{ background: 'var(--pk-butter-300)' }}>
                    {card.dueLabel}
                  </span>
                </div>
                <p className="mt-1 text-[15px] font-semibold">{card.question.stem}</p>
                {openId === card.key ? (
                  <>
                    <p className="mt-2 text-sm text-ink-600">
                      Answer: <b>{card.question.answer}</b> —{' '}
                      {card.question.options[card.question.answer]}
                    </p>
                    <p className="mt-1 text-sm">{card.question.explanation}</p>
                    <div className="mt-3">
                      <Button
                        block
                        loading={submittingId === card.key}
                        onClick={() => void remember(card.key)}
                      >
                        {submittingId === card.key ? 'Saving…' : 'Got it · +10 XP'}{' '}
                        <XpIcon size={16} />
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="mt-3">
                    <Button block variant="neutral" onClick={() => setOpenId(card.key)}>
                      Show answer
                    </Button>
                  </div>
                )}
              </Card>
            ))}
            </div>
          )}
        </>
      )}
    </main>
  )
}
