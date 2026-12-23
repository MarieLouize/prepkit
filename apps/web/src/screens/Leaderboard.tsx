import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BackLink, Button, Card, PastelHeader, XpIcon } from '../components/ui'
import { Avatar, EmptyState, ErrorState, SegmentedControl } from '../components/primitives'
import { leaderboard, squadLeaderboard } from '../data/mock'
import { api } from '../lib/api'
import { subjectMeta } from '../data/subjects'
import { useAuthStore } from '../state/authStore'

type Scope = 'national' | 'squad'

interface DisplayRow {
  key: string
  rank: number
  name: string
  xp: number
  sub?: string
  you?: boolean
  emoji?: string
  colorVar?: string
}

const podiumTone: Record<number, string> = {
  1: 'var(--pk-butter-300)',
  2: 'var(--pk-peach-300)',
  3: 'var(--pk-coral-300)',
}

const medalEmoji: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' }

export default function Leaderboard() {
  const navigate = useNavigate()
  const { scope: scopeParam } = useParams()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const [scope, setScope] = useState<Scope>(scopeParam === 'squad' ? 'squad' : 'national')

  const squadsQuery = useQuery({
    queryKey: ['squads'],
    queryFn: api.squads.list,
    enabled: realUser,
  })
  const mySquadId = squadsQuery.data?.[0]?.id

  const leaderboardQuery = useQuery({
    queryKey: ['leaderboard', scope, mySquadId],
    queryFn: () =>
      api.leaderboards.get({
        scope,
        period: 'weekly',
        limit: 50,
        squadId: scope === 'squad' ? mySquadId : undefined,
      }),
    enabled: realUser && (scope === 'national' || Boolean(mySquadId)),
  })

  const demoRows: DisplayRow[] =
    scope === 'national'
      ? leaderboard.map((row) => ({
          key: row.name,
          rank: row.rank,
          name: row.name,
          xp: row.xp,
          you: row.you,
        }))
      : squadLeaderboard.map((row) => ({
          key: row.id,
          rank: row.rank,
          name: row.name,
          xp: row.weeklyXp,
          sub: `${row.members} members`,
          you: row.you,
          emoji: row.emoji,
          colorVar: row.colorVar,
        }))

  const liveRows: DisplayRow[] = (leaderboardQuery.data?.rows ?? []).map((row) => ({
    key: row.userId,
    rank: row.rank,
    name: row.name,
    xp: row.xp,
    sub: scope === 'squad' ? `${row.xp.toLocaleString()} XP this week` : row.state || undefined,
    you: row.isMe,
  }))

  const rows = realUser ? liveRows : demoRows
  const top = rows.slice(0, 3)
  const rest = rows.slice(3)
  const podiumOrder = [top[1], top[0], top[2]].filter((row): row is DisplayRow => Boolean(row))
  const myRow = rows.find((row) => row.you)

  function selectScope(next: Scope) {
    setScope(next)
    navigate(next === 'national' ? '/leaderboard' : '/leaderboard/squad', { replace: true })
  }

  const loading = realUser && (scope === 'squad' && squadsQuery.isLoading ? true : leaderboardQuery.isLoading)
  const error = realUser && (squadsQuery.isError || leaderboardQuery.isError)

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col pb-28 lg:max-w-5xl lg:pb-10">
      <PastelHeader compact tone="butter" title="Leaderboard" subtitle="This week · XP" />

      <div className="flex flex-col gap-4 px-5 pt-3 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <BackLink label="Progress" onClick={() => navigate('/progress')} />
          <SegmentedControl
            label="Leaderboard scope"
            value={scope}
            onChange={selectScope}
            options={[
              { value: 'national', label: 'National' },
              { value: 'squad', label: 'Squad' },
            ]}
          />
        </div>

        <p className="text-[12px] font-bold text-ink-600">
          {scope === 'national'
            ? 'Top candidates this week — ranked by XP earned.'
            : realUser
              ? 'Your squad members this week — ranked by XP earned.'
              : 'Squads ranked by weekly XP from all members.'}
        </p>

        {loading && (
          <Card>
            <p className="text-sm font-bold text-ink-600">Loading leaderboard…</p>
          </Card>
        )}

        {error && (
          <Card>
            <ErrorState
              title="Could not load leaderboard"
              description="Check your connection and try again."
              onRetry={() => {
                void squadsQuery.refetch()
                void leaderboardQuery.refetch()
              }}
            />
          </Card>
        )}

        {!loading && !error && realUser && scope === 'squad' && !mySquadId && (
          <Card>
            <EmptyState
              title="No squad yet"
              description="Join or create a squad to see your squad leaderboard."
              action={<Button onClick={() => navigate('/squads')}>Open squads</Button>}
            />
          </Card>
        )}

        {!loading && !error && rows.length === 0 && (scope !== 'squad' || !realUser || mySquadId) && (
          <Card>
            <EmptyState
              title="No rankings yet"
              description="Complete some practice this week to appear on the board."
              action={<Button onClick={() => navigate('/practice')}>Start practising</Button>}
            />
          </Card>
        )}

        {!loading && !error && rows.length > 0 && (
          <>
            <div className="mx-auto w-full max-w-2xl">
              <div className="grid grid-cols-3 items-end gap-2">
                {podiumOrder.map((row) => {
                  const isFirst = row.rank === 1
                  const size = isFirst ? 56 : 44
                  return (
                    <div
                      key={row.key}
                      className="rounded-jf-lg p-3 text-center"
                      style={{
                        background: podiumTone[row.rank] ?? 'var(--pk-paper-50)',
                        boxShadow: 'var(--pk-soft)',
                        outline: row.you ? '2px solid var(--pk-line)' : undefined,
                        paddingTop: isFirst ? 18 : 12,
                        paddingBottom: isFirst ? 14 : 10,
                      }}
                    >
                      <span className="text-[18px]" aria-hidden="true">
                        {medalEmoji[row.rank] ?? `#${row.rank}`}
                      </span>
                      <div className="mx-auto mt-1 grid place-items-center">
                        {row.emoji ? (
                          <span
                            className="grid place-items-center rounded-full border-2 border-line text-[20px]"
                            style={{ width: size, height: size, background: 'var(--pk-paper-50)' }}
                            aria-hidden="true"
                          >
                            {row.emoji}
                          </span>
                        ) : (
                          <Avatar name={row.name} size={size} />
                        )}
                      </div>
                      <p className="mt-1.5 truncate text-[12px] font-extrabold text-ink-900">
                        {row.name}
                        {row.you ? ' (you)' : ''}
                      </p>
                      {row.sub && (
                        <p className="truncate text-[10px] font-bold text-ink-900/60">{row.sub}</p>
                      )}
                      <span className="pk-badge mt-1.5" style={{ background: 'var(--pk-paper-50)' }}>
                        <XpIcon size={12} />
                        {row.xp.toLocaleString()}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

            {myRow && (
              <Card
                className="mx-auto flex w-full max-w-2xl items-center gap-3"
                style={{ background: 'var(--pk-mint-100)' }}
              >
                <div className="rk" style={{ background: 'var(--pk-paper-50)' }}>
                  {myRow.rank}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="lab">{scope === 'squad' ? 'Your squad' : 'Your position'}</p>
                  <b className="block truncate text-[15px]">{myRow.name}</b>
                </div>
                <span className="flex items-center gap-1 text-[15px] font-extrabold tabular-nums">
                  <XpIcon size={15} />
                  {myRow.xp.toLocaleString()}
                </span>
              </Card>
            )}

            <section className="grid gap-2 lg:grid-cols-2">
              {rest.map((row) => (
                <div key={row.key} className={`lb ${row.you ? 'me' : ''}`}>
                  <div className="rk" style={{ background: 'var(--pk-cream-200)' }}>
                    {row.rank}
                  </div>
                  {row.emoji ? (
                    <span
                      className="grid h-10 w-10 flex-none place-items-center rounded-full border-2 border-line text-[17px]"
                      style={{ background: row.colorVar ?? 'var(--pk-cream-200)' }}
                      aria-hidden="true"
                    >
                      {row.emoji}
                    </span>
                  ) : (
                    <Avatar name={row.name} />
                  )}
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-[14px]">
                      {row.name}
                      {row.you ? ' (you)' : ''}
                    </b>
                    {row.sub && (
                      <span className="block text-[11px] font-bold text-ink-600">{row.sub}</span>
                    )}
                  </span>
                  <span className="flex flex-none items-center gap-1 text-[13px] font-extrabold tabular-nums">
                    <XpIcon size={14} />
                    {row.xp.toLocaleString()}
                  </span>
                </div>
              ))}
            </section>
          </>
        )}

        <p className="text-center text-[11px] font-bold text-ink-600">
          {realUser ? 'Live leaderboard' : 'Mock leaderboard'} · {scope === 'national' ? 'National' : 'Squad'} · this week
        </p>
      </div>
    </main>
  )
}
