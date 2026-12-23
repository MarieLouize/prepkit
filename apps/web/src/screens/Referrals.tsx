import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Button, Card } from '../components/ui'
import { Badge, ErrorState, PageHeader, toast } from '../components/primitives'
import { Check, Copy, Share2, UserPlus } from '../components/icons'
import { referralProgram } from '../data/mock'
import { api } from '../lib/api'
import { useAuthStore } from '../state/authStore'

const statusTone: Record<string, 'leaf' | 'sky' | 'neutral'> = {
  verified: 'sky',
  rewarded: 'leaf',
  pending: 'neutral',
  Subscribed: 'leaf',
  Studying: 'sky',
  Joined: 'neutral',
}

export default function Referrals() {
  const navigate = useNavigate()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const referralsQuery = useQuery({
    queryKey: ['referrals'],
    queryFn: api.referrals.summary,
    enabled: realUser,
  })

  const summary = referralsQuery.data
  const code = realUser ? (summary?.code ?? '') : referralProgram.code
  const link = `${window.location.origin}/join?ref=${code}`
  const invited = realUser ? (summary?.invites.length ?? 0) : referralProgram.invited
  const joined = realUser ? (summary?.verifiedCount ?? 0) : referralProgram.joined
  const earned = realUser
    ? (summary?.premiumMockCredits ?? 0)
    : referralProgram.earned

  async function recordShare(channel: string) {
    if (!realUser) return
    try {
      await api.share.record({ artifactType: 'referral', channel, refCode: code })
    } catch {
      // Share tracking should not block sharing.
    }
  }

  async function share() {
    await recordShare('native')
    const nav = navigator as unknown as {
      share?: (data: { title?: string; text?: string; url?: string }) => Promise<void>
    }
    try {
      if (nav.share) {
        await nav.share({
          title: 'PrepKit',
          text: 'Join me on PrepKit and let us beat JAMB together.',
          url: link,
        })
      } else {
        await navigator.clipboard.writeText(link)
        toast.success('Referral link copied')
      }
    } catch {
      return
    }
  }

  async function copy() {
    await recordShare('copy')
    try {
      await navigator.clipboard.writeText(link)
      toast.success('Referral link copied')
    } catch {
      toast.error('Could not copy link')
    }
  }

  const invites = realUser
    ? (summary?.invites ?? []).map((invite) => ({
        name: invite.name,
        date: new Date(invite.createdAt).toLocaleDateString(),
        status: invite.status,
      }))
    : referralProgram.history.map((invite) => ({
        name: invite.name,
        date: invite.date,
        status: invite.status,
      }))

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-5xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <PageHeader
        title="Invite & earn"
        subtitle="Bring a friend, both of you get rewarded."
        backLabel="Squads"
        onBack={() => navigate('/squads')}
      />

      {realUser && referralsQuery.isLoading && (
        <Card>
          <p className="text-sm font-bold text-ink-600">Loading your referrals…</p>
        </Card>
      )}

      {realUser && referralsQuery.isError && (
        <Card>
          <ErrorState
            title="Could not load referrals"
            description="Check your connection and try again."
            onRetry={() => void referralsQuery.refetch()}
          />
        </Card>
      )}

      {!(realUser && (referralsQuery.isLoading || referralsQuery.isError)) && (
        <>
          <Card>
            <div className="flex items-center justify-between">
              <span className="lab">Your code</span>
              <Badge tone="leaf">{code || '—'}</Badge>
            </div>
            <p className="mt-2 break-all rounded-jf-sm border-2 border-line bg-paper-50 p-3 text-[12px] font-bold text-ink-600">
              {realUser && !code ? 'Preparing your referral link…' : link}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button variant="neutral" onClick={copy} disabled={!code}>
                <Copy size={16} aria-hidden="true" />
                Copy
              </Button>
              <Button onClick={share} disabled={!code}>
                <Share2 size={16} aria-hidden="true" />
                Share
              </Button>
            </div>
          </Card>

          <div className="grid grid-cols-3 gap-2">
            <Card className="text-center">
              <p className="lab">Invited</p>
              <p className="font-sans text-[22px]">{invited}</p>
            </Card>
            <Card className="text-center">
              <p className="lab">Joined</p>
              <p className="font-sans text-[22px]">{joined}</p>
            </Card>
            <Card className="text-center">
              <p className="lab">Mock credits</p>
              <p className="font-sans text-[22px]">{earned}</p>
            </Card>
          </div>

          <Card>
            <p className="lab">Milestones</p>
            {realUser ? (
              <div className="mt-2 grid gap-2">
                <div className="flex items-center justify-between border-b-2 border-cream-200 pb-2">
                  <div>
                    <p className="text-sm font-bold text-ink-900">
                      {summary?.nextMilestone ?? summary?.rewardPerMilestone.requiredInvites ?? 3} verified invites
                    </p>
                    <p className="text-[12px] font-bold text-ink-600">
                      +{summary?.rewardPerMilestone.premiumMockCredits ?? 2} premium mock credits
                    </p>
                  </div>
                  <Badge tone={(summary?.remaining ?? 1) === 0 ? 'leaf' : 'neutral'}>
                    {(summary?.remaining ?? 1) === 0 ? 'Done' : `${summary?.remaining ?? 3} to go`}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-ink-900">Milestones rewarded</p>
                    <p className="text-[12px] font-bold text-ink-600">
                      Every {summary?.rewardPerMilestone.requiredInvites ?? 3} verified invites
                    </p>
                  </div>
                  <Badge tone="sky">{summary?.rewardedMilestones ?? 0}</Badge>
                </div>
              </div>
            ) : (
              <div className="mt-2 grid gap-2">
                {referralProgram.milestones.map((milestone) => (
                  <div
                    key={milestone.id}
                    className="flex items-center justify-between border-b-2 border-cream-200 pb-2 last:border-0 last:pb-0"
                  >
                    <div>
                      <p className="text-sm font-bold text-ink-900">{milestone.label}</p>
                      <p className="text-[12px] font-bold text-ink-600">{milestone.reward}</p>
                    </div>
                    <Badge tone={milestone.done ? 'leaf' : 'neutral'}>
                      {milestone.done ? (
                        <span className="inline-flex items-center gap-1">
                          <Check size={12} aria-hidden="true" /> Done
                        </span>
                      ) : (
                        'Locked'
                      )}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <p className="lab">Your invites</p>
            {invites.length === 0 ? (
              <div className="mt-2 grid gap-2">
                <p className="text-sm font-bold text-ink-600">
                  No invites yet. Share your link to get credit for the first one.
                </p>
                <Button block variant="neutral" onClick={copy}>
                  Copy invite link
                </Button>
              </div>
            ) : (
              <div className="mt-2 grid gap-2">
                {invites.map((invite) => (
                  <div
                    key={`${invite.name}-${invite.date}`}
                    className="flex items-center justify-between border-b-2 border-cream-200 pb-2 last:border-0 last:pb-0"
                  >
                    <div className="flex items-center gap-2">
                      <UserPlus size={16} className="text-ink-600" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-bold text-ink-900">{invite.name}</p>
                        <p className="text-[11px] font-bold text-ink-600">{invite.date}</p>
                      </div>
                    </div>
                    <Badge tone={statusTone[invite.status] ?? 'neutral'}>{invite.status}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}

      <p className="text-center text-[11px] text-ink-600">
        {realUser
          ? 'Invites are verified when the referred user joins PrepKit.'
          : 'Rewards are mocked in demo mode.'}
      </p>
    </main>
  )
}
