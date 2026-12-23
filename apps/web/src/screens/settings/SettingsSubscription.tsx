import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Button, Card } from '../../components/ui'
import { Badge, ErrorState, PageHeader } from '../../components/primitives'
import { api } from '../../lib/api'
import { useAuthStore } from '../../state/authStore'

const premiumFeatures = [
  'Unlimited mocks',
  'Full review + spaced repetition',
  'Offline packs',
  'Advanced gap analytics',
]

export default function SettingsSubscription() {
  const navigate = useNavigate()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const user = useAuthStore((state) => state.userEmail)
  const realUser = status === 'authenticated' && !isDemo
  const subscriptionQuery = useQuery({
    queryKey: ['subscription'],
    queryFn: api.subscription.get,
    enabled: realUser,
  })
  const data = subscriptionQuery.data
  const paid = Boolean(data?.isPremium)

  if (realUser && subscriptionQuery.isLoading) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-2xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
        <PageHeader title="Subscription" subtitle="Manage your PrepKit plan." backLabel="Settings" onBack={() => navigate('/settings')} />
        <Card>
          <p className="text-sm font-bold text-ink-600">Loading subscription…</p>
        </Card>
      </main>
    )
  }

  if (realUser && subscriptionQuery.isError) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-2xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
        <PageHeader title="Subscription" subtitle="Manage your PrepKit plan." backLabel="Settings" onBack={() => navigate('/settings')} />
        <Card>
          <ErrorState
            title="Could not load subscription"
            description="Check your connection and try again."
            onRetry={() => void subscriptionQuery.refetch()}
          />
        </Card>
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-2xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <PageHeader
        title="Subscription"
        subtitle="Manage your PrepKit plan."
        backLabel="Settings"
        onBack={() => navigate('/settings')}
      />

      <Card>
        <div className="flex items-center justify-between">
          <span className="lab">Current plan</span>
          <Badge tone={paid ? 'leaf' : 'neutral'}>{paid ? 'Premium' : 'Free'}</Badge>
        </div>
        <h2 className="mt-2 text-[26px]">
          {paid && data ? `₦${data.priceNgn.toLocaleString()}` : '₦0'}{' '}
          <span className="text-sm font-bold text-ink-600">{paid ? 'per billing period' : 'forever'}</span>
        </h2>
        <p className="mt-1 text-sm text-ink-600">
          {paid && data?.subscriptionExpiresAt
            ? `Access until ${new Date(data.subscriptionExpiresAt).toLocaleDateString()}${data.cancelAtPeriodEnd ? ' · will not renew' : ' · renews automatically'}`
            : realUser
              ? 'No renewal. Upgrade for unlimited mocks.'
              : `Signed in as ${user ?? 'demo@prepkit.app'}`}
        </p>
        <ul className="mt-3 grid gap-1 text-sm text-ink-600">
          {(paid ? premiumFeatures : ['Repeated Topics', 'Daily question + streak', '2 full mocks / month']).map((feature) => (
            <li key={feature}>✓ {feature}</li>
          ))}
        </ul>
      </Card>

      <Button block onClick={() => navigate('/subscription/manage')}>
        Manage subscription
      </Button>
      <Button block variant="neutral" onClick={() => navigate('/subscription')}>
        {paid ? 'Change plan' : 'See plans'}
      </Button>

      <Card>
        <p className="lab">Payments</p>
        <p className="mt-1 text-sm text-ink-600">
          Pay securely with Paystack using bank transfer, USSD, mobile money, or card. Cancel anytime.
        </p>
      </Card>
    </main>
  )
}
