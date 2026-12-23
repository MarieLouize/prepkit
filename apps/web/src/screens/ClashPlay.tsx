import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, StatTile, Sticker } from '../components/ui'
import { ErrorState, toast } from '../components/primitives'
import { Swords, Trophy } from '../components/icons'
import SessionRunner from '../components/SessionRunner'
import { api, type ChallengeSummary } from '../lib/api'
import { useAppStore } from '../state/appStore'
import { useAuthStore } from '../state/authStore'

export default function ClashPlay() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { code = 'demo' } = useParams()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const syncStats = useAppStore((state) => state.syncStats)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const challengeQuery = useQuery({
    queryKey: ['challenge', code],
    queryFn: () => api.challenges.get(code),
    enabled: realUser && Boolean(code),
  })
  const challenge = challengeQuery.data

  async function refreshStats() {
    try {
      const me = await api.me.get()
      syncStats({ xp: me.xp, gems: me.gems, streak: me.streak })
    } catch {
      // Stats refresh later.
    }
  }

  async function submit(answers: Array<{ questionId: string; chosen?: string | null; ms?: number }>) {
    if (submitting) return
    setSubmitting(true)
    setError('')
    try {
      const result = await api.challenges.submit(
        code,
        answers.map((answer) => ({ questionId: answer.questionId, chosen: answer.chosen ?? null })),
      )
      queryClient.setQueryData(['challenge', code], result)
      void queryClient.invalidateQueries({ queryKey: ['challenges'] })
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
      await refreshStats()
      toast.success(result.status === 'completed' ? 'Clash submitted and settled' : 'Answers submitted')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not submit your clash'
      setError(message)
      throw err
    } finally {
      setSubmitting(false)
    }
  }

  if (!realUser) {
    return <DemoClashPlay code={code} />
  }

  if (challengeQuery.isLoading) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
        <Card>
          <p className="text-sm font-bold text-ink-600">Loading clash…</p>
        </Card>
      </main>
    )
  }

  if (challengeQuery.isError || !challenge) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
        <Card>
          <ErrorState
            title="Could not load this clash"
            description="The challenge may have expired or you may not have accepted it yet."
            onRetry={() => void challengeQuery.refetch()}
          />
          <div className="mt-3 grid gap-2">
            <Button block onClick={() => navigate(`/challenge/${code}`)}>
              Open challenge
            </Button>
            <Button block variant="neutral" onClick={() => navigate('/squads')}>
              Back to squads
            </Button>
          </div>
        </Card>
      </main>
    )
  }

  if (!challenge.isCreator && !challenge.isOpponent) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
        <Card>
          <ErrorState
            title="Accept this challenge first"
            description="Open the challenge page to accept it before playing."
            onRetry={() => navigate(`/challenge/${code}`)}
          />
        </Card>
      </main>
    )
  }

  const canPlay = challenge.canSubmit && (challenge.questions?.length ?? 0) > 0
  const finished = challenge.status === 'completed' || !challenge.canSubmit

  if (canPlay && !finished) {
    return (
      <>
        <SessionRunner
          title="Clash"
          questions={challenge.questions ?? []}
          onExit={() => navigate('/squads')}
          onSubmit={submit}
        />
        {error && (
          <div className="toast show" role="alert">
            {error}
          </div>
        )}
      </>
    )
  }

  return (
    <ClashResult
      challenge={challenge}
      onBack={() => navigate('/squads')}
      onRetry={() => {
        void challengeQuery.refetch()
        navigate(`/challenge/${challenge.id}`, { replace: true })
      }}
    />
  )
}

function ClashResult({
  challenge,
  onBack,
  onRetry,
}: {
  challenge: ChallengeSummary
  onBack: () => void
  onRetry: () => void
}) {
  const viewerScore = challenge.isCreator ? challenge.creatorScore : challenge.opponentScore
  const opponentScore = challenge.isCreator ? challenge.opponentScore : challenge.creatorScore
  const total = Math.max(1, challenge.questionCount)
  const myPct = Math.round(((viewerScore ?? 0) / total) * 100)
  const oppPct = Math.round(((opponentScore ?? 0) / total) * 100)
  const settled = challenge.status === 'completed'
  const won =
    settled && challenge.winnerId
      ? challenge.isCreator
        ? challenge.winnerId === challenge.creatorId
        : challenge.winnerId === challenge.opponentId
      : null
  const tie = settled && !challenge.winnerId
  const waiting = !settled && (viewerScore !== null || opponentScore !== null)

  const tone = won ? 'var(--pk-lime-300)' : tie ? 'var(--pk-butter-300)' : 'var(--pk-sky-300)'
  const title = won ? 'Clash won!' : tie ? 'Dead even!' : waiting ? 'Answers submitted' : 'Challenge closed'
  const message = waiting
    ? opponentScore === null
      ? 'You are done. Waiting for your opponent to submit.'
      : 'You are done. Waiting for the remaining submission.'
    : won
      ? `You won${challenge.wagerGems > 0 ? ` and took ${challenge.wagerGems * 2} gems` : ''}.`
      : tie
        ? challenge.wagerGems > 0
          ? 'A draw — your entry is returned.'
          : 'A draw.'
        : challenge.status === 'cancelled'
          ? 'This challenge was cancelled by the creator.'
          : challenge.status === 'expired'
            ? 'This challenge expired.'
            : 'Your opponent took this one. Review and rematch.'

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
        <p className="lab mt-3">1v1 Clash · {challenge.subject}</p>
        <h1 className="mt-1 text-[26px]">{title}</h1>
        <p className="mt-1 text-sm font-bold text-ink-900/70">{message}</p>
        <Sticker tone="butter" width={92} rotate={9} className="absolute -right-2 -top-3">
          {won ? 'Victory' : waiting ? 'Pending' : tie ? 'Draw' : 'Done'}
        </Sticker>
      </section>

      <div className="grid grid-cols-3 gap-3">
        <StatTile label="You" value={`${myPct}%`} hint="your score" tone="lime" />
        <StatTile label="Opponent" value={`${oppPct}%`} hint="score" tone="sky" />
        <StatTile label="Wager" value={challenge.wagerGems} hint="gems each" tone="mint" />
      </div>

      <div className="grid gap-2">
        <Button block onClick={onRetry}>
          <Swords size={18} aria-hidden="true" />
          Back to challenge
        </Button>
        <Button block variant="neutral" onClick={onBack}>
          Back to squads
        </Button>
      </div>
    </main>
  )
}

function DemoClashPlay({ code }: { code: string }) {
  const navigate = useNavigate()
  const [finished, setFinished] = useState(false)
  const [score, setScore] = useState(0)
  const OPPONENT_SCORE = 78

  if (finished) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-6 lg:max-w-2xl lg:px-8">
        <section
          className="relative p-6 text-center"
          style={{ background: 'var(--pk-butter-300)', borderRadius: 'var(--pk-r-xl)' }}
        >
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border-2 border-line bg-paper-50">
            <Trophy size={30} aria-hidden="true" />
          </div>
          <p className="lab mt-3">1v1 Clash</p>
          <h1 className="mt-1 text-[26px]">
            {score > OPPONENT_SCORE ? 'Clash won!' : score === OPPONENT_SCORE ? 'Dead even!' : 'So close!'}
          </h1>
          <p className="mt-1 text-sm font-bold text-ink-900/70">
            You scored {score}%. Demo gladiator result.
          </p>
        </section>
        <div className="grid grid-cols-2 gap-3">
          <StatTile label="You" value={`${score}%`} hint="your score" tone="lime" />
          <StatTile label="Ada" value={`${OPPONENT_SCORE}%`} hint="opponent" tone="sky" />
        </div>
        <Button block onClick={() => navigate(`/challenge/${code}`, { replace: true })}>
          <Swords size={18} aria-hidden="true" />
          Rematch
        </Button>
        <Button block variant="neutral" onClick={() => navigate('/squads')}>
          Back to squads
        </Button>
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
      <Card>
        <p className="lab">Demo Clash</p>
        <h1 className="mt-1 text-[22px]">Clash flow is live</h1>
        <p className="mt-1 text-sm font-bold text-ink-600">
          Sign in with a real account to play a server-graded 1v1 Clash. Demo mode shows sample
          results only.
        </p>
        <div className="mt-3 grid gap-2">
          <Button
            block
            onClick={() => {
              setScore(82)
              setFinished(true)
            }}
          >
            Simulate demo clash
          </Button>
          <Button block variant="neutral" onClick={() => navigate('/squads')}>
            Back to squads
          </Button>
        </div>
      </Card>
    </main>
  )
}
