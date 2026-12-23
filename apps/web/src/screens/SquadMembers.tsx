import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Button, Card, XpIcon } from '../components/ui'
import { Avatar, Badge, ErrorState, PageHeader, toast } from '../components/primitives'
import { UserPlus } from '../components/icons'
import { squadMembersBySquad, squads, type SquadMemberDetail } from '../data/mock'
import { api } from '../lib/api'
import { useAuthStore } from '../state/authStore'
import { useSquadStore } from '../state/squadStore'

export default function SquadMembers() {
  const navigate = useNavigate()
  const { squadId = 'ui-science' } = useParams()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const profile = useAuthStore((state) => state.profile)
  const created = useSquadStore((state) => state.created)
  const hostOf = useSquadStore((state) => state.hostOf)

  const detailQuery = useQuery({
    queryKey: ['squad', squadId],
    queryFn: () => api.squads.detail(squadId),
    enabled: realUser && Boolean(squadId),
  })
  const detail = detailQuery.data

  const allDemo = [...created, ...squads]
  const demoSquad = allDemo.find((item) => item.id === squadId) ?? squads[0]!
  const isCreated = created.some((item) => item.id === squadId)
  const isHost = realUser ? Boolean(detail?.isHost) : hostOf.includes(squadId)

  const squadName = realUser ? (detail?.name ?? 'Squad') : demoSquad.name
  const members: SquadMemberDetail[] = realUser
    ? (detail?.members ?? []).map((member) => ({
        name: member.name,
        initials: (member.name || 'C').slice(0, 1).toUpperCase(),
        weeklyXp: member.weeklyXp,
        role: member.role === 'host' ? 'Host' : 'Member',
        joined: new Date(member.joinedAt).toLocaleDateString(),
        you: member.isMe,
      }))
    : (squadMembersBySquad[squadId] ??
      (isCreated
        ? [
            {
              name: profile.name || 'You',
              initials: (profile.name || 'You').slice(0, 1).toUpperCase(),
              weeklyXp: 0,
              role: 'Host',
              joined: 'Today',
              you: true,
            },
          ]
        : (squadMembersBySquad['ui-science'] ?? [])))

  const sorted = [...members].sort((a, b) => b.weeklyXp - a.weeklyXp)
  const inviteCode = detail?.inviteCode

  async function invite() {
    const text = inviteCode
      ? `Join my PrepKit squad "${squadName}" with invite code ${inviteCode}.`
      : `Join my PrepKit squad "${squadName}" at ${window.location.origin}/squads`
    try {
      await navigator.clipboard.writeText(text)
      toast.success(inviteCode ? `Invite code ${inviteCode} copied` : 'Invite copied')
    } catch {
      toast.error('Could not copy invite')
    }
  }

  if (realUser && detailQuery.isLoading) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-5xl lg:px-8">
        <PageHeader title="Members" subtitle="Loading squad members…" backLabel="Squad" onBack={() => navigate(`/squad/${squadId}`)} />
        <Card>
          <p className="text-sm font-bold text-ink-600">Loading members…</p>
        </Card>
      </main>
    )
  }

  if (realUser && detailQuery.isError) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-5xl lg:px-8">
        <PageHeader title="Members" subtitle="Squad members" backLabel="Squad" onBack={() => navigate(`/squad/${squadId}`)} />
        <Card>
          <ErrorState
            title="Could not load members"
            description="Check your connection and try again."
            onRetry={() => void detailQuery.refetch()}
          />
        </Card>
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-5xl lg:px-8">
      <PageHeader
        title="Members"
        subtitle={`${squadName} · ${members.length} members`}
        backLabel="Squad"
        onBack={() => navigate(`/squad/${squadId}`)}
        action={
          <Button onClick={() => void invite()}>
            <UserPlus size={16} aria-hidden="true" />
            Invite
          </Button>
        }
      />

      {realUser && inviteCode && (
        <Card>
          <p className="lab">Invite code</p>
          <p className="mt-1 break-all rounded-jf-sm border-2 border-line bg-paper-50 p-3 text-[16px] font-extrabold tracking-wide">
            {inviteCode}
          </p>
        </Card>
      )}

      <div className="grid gap-2 lg:grid-cols-2 lg:items-start">
        {sorted.map((member, index) => (
          <Card key={`${member.name}-${index}`} className={member.you ? 'bg-cream-100' : undefined}>
            <div className="flex items-center gap-3">
              <Avatar name={member.name} size={44} />
              <div className="min-w-0 flex-1">
                <p className="text-[16px] font-extrabold text-ink-900">
                  {member.name} {member.you ? '(you)' : ''}
                </p>
                <p className="text-[12px] font-bold text-ink-600">
                  {member.role} · joined {member.joined}
                </p>
              </div>
              <div className="grid flex-none justify-items-end gap-1">
                <Badge tone={member.role === 'Host' ? 'leaf' : 'neutral'}>{member.role}</Badge>
                <span className="flex items-center gap-1 text-[12px] font-extrabold tabular-nums">
                  <XpIcon size={13} />
                  {member.weeklyXp.toLocaleString()} XP
                </span>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <p className="text-center text-[11px] font-bold text-ink-600">
        {isHost
          ? 'You’re the host — manage squad settings or transfer host from Settings.'
          : 'Only the squad host can change squad settings.'}
      </p>
    </main>
  )
}
