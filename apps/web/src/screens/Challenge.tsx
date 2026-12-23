import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, CoinIcon, Sticker } from '../components/ui'
import { Avatar, ErrorState, toast } from '../components/primitives'
import { Swords, Trophy } from '../components/icons'
import { squads } from '../data/mock'
import { api } from '../lib/api'
import { subjectMeta } from '../data/subjects'
import { useAppStore } from '../state/appStore'
import { useAuthStore } from '../state/authStore'

export default function Challenge() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { code = 'demo' } = useParams()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const authenticated = status === 'authenticated'
  const realUser = authenticated && !isDemo
  const coins = useAppStore((state) => state.coins)
  const addCoins = useAppStore((state) => state.addCoins)
  const syncStats = useAppStore((state) => state.syncStats)
  const [busy, setBusy] = useState(false)

  const challengeQuery = useQuery({
    queryKey: ['challenge', code],
    queryFn: () => api.challenges.get(code),
    enabled: realUser && Boolean(code),
  })
  const challenge = challengeQuery.data

  const demoSquad = squads.find((item) => item.id === code) ?? squads[1]!
  const ENTRY = realUser ? (challenge?.wagerGems ?? 0) : 50
  const POT = ENTRY * 2
  const canAfford = coins >= ENTRY

  async function refreshStats() {
    try {
      const me = await api.me.get()
      syncStats({ xp: me.xp, gems: me.gems, streak: me.streak })
    } catch {
      // Stats will refresh on the next dashboard load.
    }
  }

  async function accept() {
    if (!authenticated) {
      navigate('/login')
      return
    }
    if (!realUser) {
      if (!canAfford) {
        toast.error(`You need ${ENTRY} gems to enter a Clash`)
        return
      }
      addCoins(-ENTRY)
      navigate(`/clash/${code}/play`)
      return
    }
    if (!challenge) return
    if (challenge.isCreator || challenge.isOpponent) {
      navigate(`/clash/${challenge.id}/play`)
      return
    }
    if (challenge.status !== 'open') {
      toast.error('This challenge is no longer open')
      return
    }
    if (busy) return
    setBusy(true)
    try {
      const accepted = await api.challenges.accept(challenge.id)
      queryClient.setQueryData(['challenge', challenge.id], accepted)
      void queryClient.invalidateQueries({ queryKey: ['challenges'] })
      await refreshStats()
      toast.success('Challenge accepted')
      navigate(`/clash/${challenge.id}/play`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not accept challenge')
    } finally {
      setBusy(false)
    }
  }

  if (realUser && challengeQuery.isLoading) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
        <button type="button" className="lnk self-start" onClick={() => navigate('/squads')}>
          ← Squads
        </button>
        <Card>
          <p className="text-sm font-bold text-ink-600">Loading challenge…</p>
        </Card>
      </main>
    )
  }

  if (realUser && challengeQuery.isError) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
        <button type="button" className="lnk self-start" onClick={() => navigate('/squads')}>
          ← Squads
        </button>
        <Card>
          <ErrorState
            title="Could not load this challenge"
            description="The challenge may have expired or your connection dropped."
            onRetry={() => void challengeQuery.refetch()}
          />
        </Card>
      </main>
    )
  }

  if (realUser && !challenge) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
        <button type="button" className="lnk self-start" onClick={() => navigate('/squads')}>
          ← Squads
        </button>
        <Card>
          <ErrorState
            title="Challenge not found"
            description="Return to squads to start a new clash."
            onRetry={() => navigate('/squads')}
          />
        </Card>
      </main>
    )
  }

  const subjectCode = realUser ? challenge?.subject ?? 'BIO' : 'BIO'
  const meta = subjectMeta(subjectCode)
  const questionCount = realUser ? (challenge?.questionCount ?? 10) : 10
  const statusValue = realUser ? challenge?.status : 'open'
  const joined = Boolean(realUser && (challenge?.isCreator || challenge?.isOpponent))
  const canPlay = Boolean(realUser && challenge?.canSubmit) || joined
  const isCompleted = statusValue === 'completed' || statusValue === 'cancelled' || statusValue === 'expired'

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
      <div className="flex items-center justify-between">
        <button
          type="button"
          className="lnk"
          onClick={() => navigate(authenticated ? '/squads' : '/welcome')}
        >
          ← {authenticated ? 'Squads' : 'Welcome'}
        </button>
        {authenticated && (
          <span className="cur" aria-label={`${coins} gems`}>
            <CoinIcon size={15} />
            {coins.toLocaleString()}
          </span>
        )}
      </div>

      <section
        className="relative p-5 text-center"
        style={{ background: 'var(--pk-lilac-300)', borderRadius: 'var(--pk-r-xl)' }}
      >
        <div className="flex items-center justify-center gap-3">
          <Avatar name={realUser ? (challenge?.isCreator ? 'You' : 'Challenger') : 'Ada Okoye'} size={56} />
          <Swords size={28} className="text-ink-900" aria-hidden="true" />
          <Avatar
            name={realUser ? (challenge?.isOpponent ? 'You' : challenge?.isCreator ? 'Opponent' : 'You') : 'You'}
            size={56}
            tone="var(--pk-sub-english)"
          />
        </div>
        <h1 className="mt-3 text-[24px]">
          {realUser
            ? isCompleted
              ? 'Challenge settled'
              : challenge?.isCreator
                ? 'Your Clash is ready'
                : joined
                  ? 'Return to your Clash'
                  : 'A candidate challenges you'
            : 'Ada challenges you to a Clash'}
        </h1>
        <p className="mt-1 text-sm font-bold text-ink-900/70">
          {meta?.name ?? 'Biology'} · {questionCount} questions
          {!realUser ? ` · Squad: ${demoSquad.name}` : ''}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <span className="pk-badge" style={{ background: 'var(--pk-paper-50)' }}>
            <Trophy size={14} aria-hidden="true" /> {questionCount} questions
          </span>
          <span className="pk-badge" style={{ background: 'var(--pk-paper-50)' }}>
            <CoinIcon size={14} /> Entry {ENTRY} gems
          </span>
          {ENTRY > 0 && (
            <span className="pk-badge" style={{ background: 'var(--pk-paper-50)' }}>
              Pot {POT} gems
            </span>
          )}
        </div>
        <Sticker tone="butter" width={88} rotate={9} className="absolute -right-2 -top-3">
          Clash
        </Sticker>
      </section>

      <Card>
        <p className="lab">How it works</p>
        <ul className="mt-2 grid gap-1 text-sm font-bold text-ink-600">
          <li>· Both of you take the same {meta?.name ?? 'subject'} set.</li>
          <li>· Higher score takes the pot.</li>
          <li>· No negative marking — attempt everything.</li>
          <li>· Gems are the only currency you stake in a Clash.</li>
        </ul>
      </Card>

      {isCompleted ? (
        <Button block onClick={() => navigate(`/clash/${code}/play`)}>
          View result
        </Button>
      ) : canPlay ? (
        <Button block onClick={() => navigate(`/clash/${code}/play`)}>
          {challenge?.isCreator && challenge.canSubmit ? 'Start Clash' : 'Continue Clash'}
        </Button>
      ) : (
        <Button block loading={busy} disabled={authenticated && !canAfford} onClick={() => void accept()}>
          {!authenticated
            ? 'Log in to accept'
            : busy
              ? 'Accepting…'
              : canAfford
                ? `Accept Clash${ENTRY > 0 ? ` · ${ENTRY} gems` : ''}`
                : `Need ${ENTRY} gems`}
        </Button>
      )}
      <Button
        block
        variant="neutral"
        onClick={() => navigate(authenticated ? '/squads' : '/welcome')}
      >
        Not now
      </Button>
    </main>
  )
}
