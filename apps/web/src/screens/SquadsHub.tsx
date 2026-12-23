import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, PastelHeader, XpIcon } from '../components/ui'
import { BottomSheet, ErrorState, Input, toast } from '../components/primitives'
import { ChevronRight, Plus } from '../components/icons'
import { squadLeaderboard, squads } from '../data/mock'
import { api, type SquadSummary } from '../lib/api'
import { useAuthStore } from '../state/authStore'
import { useSquadStore } from '../state/squadStore'

const squadTones = [
  'var(--pk-sub-bio)',
  'var(--pk-sub-english)',
  'var(--pk-sub-physics)',
  'var(--pk-sub-chem)',
  'var(--pk-sub-econ)',
  'var(--pk-sub-gov)',
]

function toneFor(id: string): string {
  let sum = 0
  for (let i = 0; i < id.length; i += 1) sum += id.charCodeAt(i)
  return squadTones[sum % squadTones.length] ?? 'var(--pk-sub-bio)'
}

export default function SquadsHub() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo

  const joined = useSquadStore((state) => state.joined)
  const created = useSquadStore((state) => state.created)
  const demoJoin = useSquadStore((state) => state.join)
  const createDemoSquad = useSquadStore((state) => state.createSquad)

  const [createOpen, setCreateOpen] = useState(false)
  const [premiumOpen, setPremiumOpen] = useState(false)
  const [name, setName] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [busy, setBusy] = useState(false)

  const meQuery = useQuery({
    queryKey: ['me'],
    queryFn: api.me.get,
    enabled: realUser,
  })
  const mySquadsQuery = useQuery({
    queryKey: ['squads'],
    queryFn: api.squads.list,
    enabled: realUser,
  })
  const discoverQuery = useQuery({
    queryKey: ['squads', 'discover'],
    queryFn: api.squads.discover,
    enabled: realUser,
  })
  const leaderboardQuery = useQuery({
    queryKey: ['squads', 'leaderboard'],
    queryFn: api.squads.leaderboard,
    enabled: realUser,
  })

  const premium = realUser
    ? Boolean(meQuery.data?.entitlement.isPremium)
    : useSquadStore.getState().hostOf.length > 0 || false

  const demoAll: SquadSummary[] = [...created, ...squads].map((squad) => ({
    id: squad.id,
    name: squad.name,
    emoji: squad.emoji,
    description: squad.description,
    privacy: squad.privacy === 'Open' ? 'open' : 'invite',
    targetXp: squad.targetXp,
    memberCount: squad.members,
    weeklyXp: squad.weeklyXp,
    rank: squad.rank,
  }))
  const realMine = mySquadsQuery.data ?? []
  const mySquads: SquadSummary[] = realUser ? realMine : demoAll.filter((squad) => joined.includes(squad.id))
  const discover: SquadSummary[] = realUser
    ? (discoverQuery.data ?? [])
    : demoAll.filter((squad) => !joined.includes(squad.id))
  const board = realUser
    ? (leaderboardQuery.data ?? []).map((row) => ({
        rank: row.rank,
        id: row.id,
        name: row.name,
        emoji: row.emoji,
        weeklyXp: row.weeklyXp,
        memberCount: row.memberCount,
        you: mySquads.some((squad) => squad.id === row.id),
      }))
    : squadLeaderboard.map((row) => ({
        rank: row.rank,
        id: row.id,
        name: row.name,
        emoji: row.emoji,
        weeklyXp: row.weeklyXp,
        memberCount: row.members,
        you: row.you,
      }))

  function invalidateSquads() {
    void queryClient.invalidateQueries({ queryKey: ['squads'] })
  }

  function openNew() {
    if (premium) setCreateOpen(true)
    else setPremiumOpen(true)
  }

  async function create() {
    if (!name.trim() || busy) {
      if (!name.trim()) toast.error('Give your squad a name')
      return
    }
    if (!realUser) {
      const squad = createDemoSquad(name)
      setCreateOpen(false)
      setName('')
      toast.success('Squad created')
      navigate(`/squad/${squad.id}`)
      return
    }
    setBusy(true)
    try {
      const squad = await api.squads.create({
        name: name.trim(),
        emoji: '🛡️',
        description: 'A fresh squad — invite friends to start.',
      })
      setCreateOpen(false)
      setName('')
      invalidateSquads()
      toast.success('Squad created')
      navigate(`/squad/${squad.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create squad')
    } finally {
      setBusy(false)
    }
  }

  async function joinSquad(id: string) {
    if (!realUser) {
      demoJoin(id)
      toast.success('Joined squad')
      navigate(`/squad/${id}`)
      return
    }
    if (busy) return
    setBusy(true)
    try {
      const squad = await api.squads.join({ squadId: id })
      invalidateSquads()
      toast.success('Joined squad')
      navigate(`/squad/${squad.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not join squad')
    } finally {
      setBusy(false)
    }
  }

  async function joinWithCode() {
    if (!joinCode.trim() || busy) return
    if (!realUser) {
      toast.error('Invite codes are available after signing in')
      return
    }
    setBusy(true)
    try {
      const squad = await api.squads.join({ inviteCode: joinCode.trim() })
      setJoinCode('')
      invalidateSquads()
      toast.success('Joined squad')
      navigate(`/squad/${squad.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Invalid invite code')
    } finally {
      setBusy(false)
    }
  }

  const loadingReal =
    realUser && (mySquadsQuery.isLoading || discoverQuery.isLoading || leaderboardQuery.isLoading)
  const errorReal =
    realUser && (mySquadsQuery.isError || discoverQuery.isError || leaderboardQuery.isError)

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col pb-28 lg:max-w-5xl lg:px-8 lg:pb-10">
      <PastelHeader
        title="Squads"
        subtitle="Study together, climb together"
        tone="peach"
        action={
          <Button className="h-11 min-w-0 px-4 text-[14px]" onClick={openNew}>
            <Plus size={16} aria-hidden="true" />
            New
          </Button>
        }
      />

      <div className="flex flex-col gap-5 px-5 pt-4">
        {loadingReal && (
          <Card>
            <p className="text-sm font-bold text-ink-600">Loading squads…</p>
          </Card>
        )}

        {errorReal && (
          <Card>
            <ErrorState
              title="Could not load squads"
              description="Check your connection and try again."
              onRetry={() => {
                void mySquadsQuery.refetch()
                void discoverQuery.refetch()
                void leaderboardQuery.refetch()
              }}
            />
          </Card>
        )}

        {!loadingReal && !errorReal && (
          <>
            <section className="grid gap-2">
              <h2 className="text-[22px]">My squads</h2>
              {mySquads.length === 0 ? (
                <Card>
                  <div className="grid gap-3">
                    <p className="text-sm font-bold text-ink-600">
                      You are not in a squad yet. Join an open squad below, or ask a friend for an
                      invite code.
                    </p>
                    {realUser && (
                      <div className="flex gap-2">
                        <Input
                          label="Invite code"
                          placeholder="e.g. AB12CD34"
                          value={joinCode}
                          onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
                        />
                        <Button
                          className="mt-5 h-11 min-w-0 px-4 text-[13px]"
                          disabled={!joinCode.trim()}
                          loading={busy}
                          onClick={() => void joinWithCode()}
                        >
                          Join
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              ) : (
                <>
                  {mySquads.map((squad) => (
                    <button
                      key={squad.id}
                      type="button"
                      className="sc"
                      onClick={() => navigate(`/squad/${squad.id}`)}
                    >
                      <span
                        className="bd"
                        style={{ background: toneFor(squad.id), fontSize: 20 }}
                        aria-hidden="true"
                      >
                        {squad.emoji}
                      </span>
                      <span className="t">
                        <b>{squad.name}</b>
                        <span>
                          {squad.memberCount} {squad.memberCount === 1 ? 'member' : 'members'} ·
                          Rank #{squad.rank} · {squad.weeklyXp.toLocaleString()} XP this week
                        </span>
                      </span>
                      <span className="pc">
                        <ChevronRight size={18} aria-hidden="true" />
                      </span>
                    </button>
                  ))}
                  {realUser && (
                    <div className="flex gap-2">
                      <Input
                        label="Join another squad"
                        placeholder="Invite code"
                        value={joinCode}
                        onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
                      />
                      <Button
                        className="mt-5 h-11 min-w-0 px-4 text-[13px]"
                        disabled={!joinCode.trim()}
                        loading={busy}
                        onClick={() => void joinWithCode()}
                      >
                        Join
                      </Button>
                    </div>
                  )}
                </>
              )}
            </section>

            <section className="grid gap-2">
              <h2 className="text-[22px]">Discover</h2>
              {discover.length === 0 ? (
                <Card>
                  <p className="text-sm font-bold text-ink-600">
                    No open squads to join right now. Create one to invite friends.
                  </p>
                </Card>
              ) : (
                discover.map((squad) => (
                  <div key={squad.id} className="flex items-center gap-2">
                    <button
                      type="button"
                      className="sc min-w-0 flex-1"
                      style={{ width: 'auto' }}
                      onClick={() => navigate(`/squad/${squad.id}`)}
                    >
                      <span
                        className="bd"
                        style={{ background: toneFor(squad.id), fontSize: 20 }}
                        aria-hidden="true"
                      >
                        {squad.emoji}
                      </span>
                      <span className="t">
                        <b>{squad.name}</b>
                        <span>
                          {squad.privacy === 'open' ? 'Open' : 'Invite'} · {squad.memberCount}{' '}
                          {squad.memberCount === 1 ? 'member' : 'members'} · Rank #{squad.rank}
                        </span>
                      </span>
                    </button>
                    {squad.privacy === 'open' ? (
                      <Button
                        variant="neutral"
                        className="h-9 min-w-0 flex-none px-3 text-[13px]"
                        loading={busy}
                        onClick={() => void joinSquad(squad.id)}
                      >
                        Join
                      </Button>
                    ) : (
                      <span
                        className="pk-badge flex-none"
                        style={{ background: 'var(--pk-cream-200)' }}
                      >
                        Invite
                      </span>
                    )}
                  </div>
                ))
              )}
            </section>

            <section>
              <div className="mb-2 flex items-end justify-between">
                <h2 className="text-[22px]">Squad leaderboard</h2>
                <span className="lab">This week · XP</span>
              </div>
              <Card>
                {board.length === 0 ? (
                  <p className="text-sm font-bold text-ink-600">
                    No squad rankings yet. Earn XP with your squad to appear here.
                  </p>
                ) : (
                  <div className="grid gap-2">
                    {board.map((row) => (
                      <div key={row.id} className={`lb ${row.you ? 'me' : ''}`}>
                        <div
                          className="rk"
                          style={{
                            background:
                              row.rank === 1
                                ? 'var(--pk-butter-300)'
                                : row.rank === 2
                                  ? 'var(--pk-peach-300)'
                                  : row.rank === 3
                                    ? 'var(--pk-coral-300)'
                                    : 'var(--pk-cream-200)',
                          }}
                        >
                          {row.rank}
                        </div>
                        <span
                          className="grid h-9 w-9 flex-none place-items-center rounded-full border-2 border-line text-[17px]"
                          style={{ background: toneFor(row.id) }}
                          aria-hidden="true"
                        >
                          {row.emoji}
                        </span>
                        <span className="min-w-0 flex-1">
                          <b className="block truncate text-[14px]">
                            {row.name}
                            {row.you ? ' (you)' : ''}
                          </b>
                          <span className="text-[11px] font-bold text-ink-600">
                            {row.memberCount} {row.memberCount === 1 ? 'member' : 'members'}
                          </span>
                        </span>
                        <span className="flex items-center gap-1 text-[13px] font-extrabold tabular-nums">
                          <XpIcon size={14} />
                          {row.weeklyXp.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </section>
          </>
        )}
      </div>

      <BottomSheet
        open={premiumOpen}
        onOpenChange={setPremiumOpen}
        title="Create a squad"
        footer={
          <Button
            block
            onClick={() => {
              setPremiumOpen(false)
              navigate('/subscription')
            }}
          >
            See Premium plans
          </Button>
        }
      >
        <div className="grid gap-3">
          <div
            className="rounded-jf-md border-2 border-line p-4 text-center"
            style={{ background: 'var(--pk-butter-300)' }}
          >
            <p className="text-[26px]" aria-hidden="true">
              🛡️
            </p>
            <p className="mt-1 text-[15px] font-extrabold">Squad creation is Premium</p>
          </div>
          <p className="text-sm font-bold text-ink-600">
            Creating and managing a squad is part of Premium. Joining an existing squad is always
            free.
          </p>
        </div>
      </BottomSheet>

      <BottomSheet
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create a squad"
        footer={
          <Button block loading={busy} onClick={() => void create()}>
            {busy ? 'Creating…' : 'Create squad'}
          </Button>
        }
      >
        <div className="grid gap-3">
          <Input
            label="Squad name"
            placeholder="e.g. JAMB 2027 Aces"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <p className="text-sm font-bold text-ink-600">
            Premium active. You’ll be the host — you can invite friends and manage the squad.
          </p>
        </div>
      </BottomSheet>
    </main>
  )
}
