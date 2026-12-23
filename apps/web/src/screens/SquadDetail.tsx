import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { BackLink, Button, Card, ProgressBar, StatTile, XpIcon } from '../components/ui'
import { Avatar, Badge, ErrorState, toast } from '../components/primitives'
import { ChevronRight, Swords, UserPlus, Users } from '../components/icons'
import {
  squadActivityBySquad,
  squadDuels,
  squadMembersBySquad,
  squads,
  type SquadMemberDetail,
} from '../data/mock'
import { api } from '../lib/api'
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

export default function SquadDetail() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { squadId = 'ui-science' } = useParams()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const profile = useAuthStore((state) => state.profile)

  const created = useSquadStore((state) => state.created)
  const joined = useSquadStore((state) => state.joined)
  const hostOf = useSquadStore((state) => state.hostOf)
  const demoJoin = useSquadStore((state) => state.join)
  const [joining, setJoining] = useState(false)
  const [clashing, setClashing] = useState(false)

  const detailQuery = useQuery({
    queryKey: ['squad', squadId],
    queryFn: () => api.squads.detail(squadId),
    enabled: realUser && Boolean(squadId),
  })
  const boardQuery = useQuery({
    queryKey: ['squads', 'leaderboard'],
    queryFn: api.squads.leaderboard,
    enabled: realUser,
  })

  const demoAll = [...created, ...squads]
  const demoSquad = demoAll.find((item) => item.id === squadId)
  const detail = detailQuery.data
  const boardRank = (boardQuery.data ?? []).find((row) => row.id === squadId)?.rank

  const squad = realUser
    ? detail
      ? {
          id: detail.id,
          name: detail.name,
          emoji: detail.emoji,
          description: detail.description ?? '',
          privacy: detail.privacy === 'open' ? 'Open' : 'Invite',
          rank: boardRank ?? 0,
          memberCount: detail.memberCount,
          weeklyXp: detail.weeklyXp,
          targetXp: detail.targetXp,
          colorVar: toneFor(detail.id),
          isHost: detail.isHost,
          isMember: detail.isMember,
          inviteCode: detail.inviteCode,
        }
      : null
    : demoSquad
      ? {
          id: demoSquad.id,
          name: demoSquad.name,
          emoji: demoSquad.emoji,
          description: demoSquad.description,
          privacy: demoSquad.privacy,
          rank: demoSquad.rank,
          memberCount: demoSquad.members,
          weeklyXp: demoSquad.weeklyXp,
          targetXp: demoSquad.targetXp,
          colorVar: demoSquad.colorVar,
          isHost: hostOf.includes(demoSquad.id),
          isMember: joined.includes(demoSquad.id),
          inviteCode: undefined as string | undefined,
        }
      : null

  if (realUser && detailQuery.isLoading) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
        <BackLink label="Squads" onClick={() => navigate('/squads')} />
        <Card>
          <p className="text-sm font-bold text-ink-600">Loading squad…</p>
        </Card>
      </main>
    )
  }

  if (realUser && detailQuery.isError) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
        <BackLink label="Squads" onClick={() => navigate('/squads')} />
        <Card>
          <ErrorState
            title="Could not load this squad"
            description="It may be invite-only, removed, or your connection dropped."
            onRetry={() => void detailQuery.refetch()}
          />
          <div className="mt-3">
            <Button block onClick={() => navigate('/squads')}>
              Back to Squads
            </Button>
          </div>
        </Card>
      </main>
    )
  }

  if (!squad) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
        <BackLink label="Squads" onClick={() => navigate('/squads')} />
        <Card className="text-center">
          <h1 className="text-[24px]">Squad not found</h1>
          <p className="mt-1 text-sm font-bold text-ink-600">This squad may have been removed.</p>
          <div className="mt-3">
            <Button block onClick={() => navigate('/squads')}>
              Back to Squads
            </Button>
          </div>
        </Card>
      </main>
    )
  }

  const members: SquadMemberDetail[] = realUser
    ? (detail?.members ?? []).map((member) => ({
        name: member.name,
        initials: (member.name || 'C').slice(0, 1).toUpperCase(),
        weeklyXp: member.weeklyXp,
        role: member.role === 'host' ? 'Host' : 'Member',
        joined: new Date(member.joinedAt).toLocaleDateString(),
        you: member.isMe,
      }))
    : (squadMembersBySquad[squad.id] ?? [])

  const sortedMembers = [...members].sort((a, b) => b.weeklyXp - a.weeklyXp)
  const duel = squadDuels[squad.id]
  const activity = squadActivityBySquad[squad.id] ?? []

  function invite() {
    const code = squad!.inviteCode
    const text = code
      ? `Join my PrepKit squad "${squad!.name}" with invite code ${code}.`
      : `Join my PrepKit squad "${squad!.name}" and let us beat JAMB together.`
    const url = `${window.location.origin}/squads`
    const nav = navigator as unknown as {
      share?: (data: { title?: string; text?: string; url?: string }) => Promise<void>
    }
    void (async () => {
      try {
        if (nav.share) {
          await nav.share({ title: 'PrepKit squad', text, url })
        } else {
          await navigator.clipboard.writeText(`${text} ${url}`)
          toast.success(code ? `Invite code ${code} copied` : 'Invite copied')
        }
      } catch {
        // ignore cancelled share
      }
    })()
  }

  async function joinOpen() {
    if (!realUser) {
      demoJoin(squad!.id)
      toast.success(`Joined ${squad!.name}`)
      return
    }
    if (joining) return
    setJoining(true)
    try {
      await api.squads.join({ squadId: squad!.id })
      toast.success(`Joined ${squad!.name}`)
      void queryClient.invalidateQueries({ queryKey: ['squad', squadId] })
      void queryClient.invalidateQueries({ queryKey: ['squads'] })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not join squad')
    } finally {
      setJoining(false)
    }
  }

  async function startClash() {
    if (!realUser) {
      navigate(`/challenge/${squad!.id}`)
      return
    }
    if (clashing) return
    setClashing(true)
    try {
      const subject = profile.subjects.find((code) => code !== 'ENG') ?? 'BIO'
      const challenge = await api.challenges.create({ subject, questionCount: 10, wagerGems: 0 })
      queryClient.setQueryData(['challenge', challenge.id], challenge)
      navigate(`/clash/${challenge.id}/play`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not start a clash')
    } finally {
      setClashing(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-3xl lg:px-8">
      <BackLink label="Squads" onClick={() => navigate('/squads')} />

      <section
        className="relative p-5"
        style={{ background: 'var(--pk-peach-300)', borderRadius: 'var(--pk-r-lg)' }}
      >
        <div className="flex items-center gap-3">
          <span
            className="grid h-14 w-14 flex-none place-items-center rounded-full border-2 border-line text-[24px]"
            style={{ background: squad.colorVar }}
            aria-hidden="true"
          >
            {squad.emoji}
          </span>
          <div className="min-w-0">
            <h1 className="text-[22px] leading-tight">{squad.name}</h1>
            <p className="text-[13px] font-bold text-ink-900/70">{squad.description}</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {squad.rank > 0 && (
            <span className="pk-badge" style={{ background: 'var(--pk-paper-50)' }}>
              Rank #{squad.rank}
            </span>
          )}
          <Badge tone={squad.privacy === 'Open' ? 'leaf' : 'neutral'}>{squad.privacy}</Badge>
          {squad.isHost && <Badge tone="butter">Host</Badge>}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <StatTile label="Members" value={squad.memberCount} hint="in squad" tone="sky" />
        <StatTile
          label="Weekly XP"
          value={squad.weeklyXp.toLocaleString()}
          hint="this week"
          tone="butter"
        />
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <span className="lab">Weekly target</span>
          <span className="text-[12px] font-bold text-ink-600">
            {squad.weeklyXp.toLocaleString()} / {squad.targetXp.toLocaleString()} XP
          </span>
        </div>
        <div className="mt-2">
          <ProgressBar
            value={(squad.weeklyXp / Math.max(1, squad.targetXp)) * 100}
            label="Weekly squad target"
          />
        </div>
      </Card>

      {!realUser && duel && (
        <Card>
          <div className="flex items-center justify-between">
            <p className="lab">Weekly duel</p>
            <span className="text-[11px] font-bold text-ink-600">This week · XP</span>
          </div>
          <div className="mt-2.5 grid gap-3">
            {[
              {
                name: squad.name,
                emoji: squad.emoji,
                colorVar: squad.colorVar,
                xp: squad.weeklyXp,
                you: true,
              },
              {
                name: duel.rivalName,
                emoji: duel.rivalEmoji,
                colorVar: duel.rivalColorVar,
                xp: duel.rivalWeeklyXp,
                you: false,
              },
            ].map((side) => {
              const max = Math.max(squad.weeklyXp, duel.rivalWeeklyXp, 1)
              return (
                <div key={side.name}>
                  <div className="flex items-center justify-between text-[13px] font-bold">
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="grid h-7 w-7 flex-none place-items-center rounded-full border-2 border-line text-[14px]"
                        style={{ background: side.colorVar }}
                        aria-hidden="true"
                      >
                        {side.emoji}
                      </span>
                      <span className="truncate">
                        {side.name}
                        {side.you ? ' (you)' : ''}
                      </span>
                    </span>
                    <span className="flex flex-none items-center gap-1 tabular-nums">
                      <XpIcon size={13} />
                      {side.xp.toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-1">
                    <ProgressBar value={(side.xp / max) * 100} label={`${side.name} weekly XP`} />
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      )}

      {squad.isMember ? (
        <div className="grid gap-2">
          <Button block onClick={invite}>
            <UserPlus size={18} aria-hidden="true" />
            Invite friends
          </Button>
          <Button block variant="secondary" loading={clashing} onClick={() => void startClash()}>
            <Swords size={18} aria-hidden="true" />
            {clashing ? 'Starting…' : 'Start a 1v1 Clash'}
          </Button>
        </div>
      ) : squad.privacy === 'Open' ? (
        <Button block loading={joining} onClick={() => void joinOpen()}>
          {joining ? 'Joining…' : 'Join squad'}
        </Button>
      ) : (
        <Card style={{ background: 'var(--pk-cream-100)' }}>
          <p className="text-sm font-bold text-ink-600">
            This squad is invite-only. Ask a member for an invite code to join.
          </p>
        </Card>
      )}

      <div className={`grid gap-2 ${squad.isHost ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <Button variant="neutral" onClick={() => navigate(`/squad/${squad.id}/members`)}>
          <Users size={18} aria-hidden="true" />
          Members
        </Button>
        {squad.isHost && (
          <Button variant="neutral" onClick={() => navigate(`/squad/${squad.id}/settings`)}>
            Settings
            <ChevronRight size={18} aria-hidden="true" />
          </Button>
        )}
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <p className="lab">This week · XP</p>
          <button
            type="button"
            className="lnk"
            onClick={() => navigate(`/squad/${squad.id}/members`)}
          >
            View all
          </button>
        </div>
        <div className="mt-2 grid gap-2">
          {sortedMembers.slice(0, 4).map((member, index) => (
            <div key={`${member.name}-${index}`} className={`lb ${member.you ? 'me' : ''}`}>
              <div className="rk">{index + 1}</div>
              <Avatar name={member.name} />
              <b className="flex-1 truncate">
                {member.name}
                {member.you ? ' (you)' : ''}
              </b>
              <span className="flex items-center gap-1 text-[12px] font-extrabold tabular-nums">
                <XpIcon size={14} />
                {member.weeklyXp.toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </Card>

      {!realUser && (
        <Card>
          <p className="lab">Activity</p>
          {activity.length === 0 ? (
            <p className="mt-2 text-sm font-bold text-ink-600">
              No activity yet. Play a mock or drill to get things moving.
            </p>
          ) : (
            <div className="mt-2 grid gap-2">
              {activity.map((item) => (
                <div
                  key={item.id}
                  className="border-b border-cream-200 pb-2 last:border-0 last:pb-0"
                >
                  <p className="text-sm font-semibold">{item.text}</p>
                  <p className="text-[11px] font-bold text-ink-600">{item.time}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </main>
  )
}
