import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Button, Card, PastelHeader, Sticker } from '../components/ui'
import { Badge, ErrorState } from '../components/primitives'
import { Check } from '../components/icons'
import { plans as demoPlans } from '../data/mock'
import { api } from '../lib/api'
import { useAuthStore } from '../state/authStore'

const planTone: Record<string, string> = {
  free: 'var(--pk-paper-50)',
  monthly: 'var(--pk-mint-300)',
  exam: 'var(--pk-butter-300)',
}

const premiumFeatures = [
  'Everything in Free',
  'Unlimited mocks',
  'Full review + spaced repetition',
  'Offline packs',
  'Advanced gap analytics',
]

const freeFeatures = [
  'Full Repeated Topics access',
  'Daily question + streak',
  '2 full mocks / month',
  'Topic drills',
  'Shareable score cards',
]

export default function Subscription() {
  const navigate = useNavigate()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo

  const subscriptionQuery = useQuery({
    queryKey: ['subscription'],
    queryFn: api.subscription.get,
    enabled: realUser,
  })

  const displayPlans = realUser
    ? [
        {
          id: 'free',
          name: 'Free',
          price: '₦0',
          cadence: 'forever',
          blurb: 'Enough to start strong.',
          features: freeFeatures,
          highlight: false,
        },
        ...(subscriptionQuery.data?.plans ?? []).map((plan) => ({
          id: plan.code,
          name: plan.name,
          price: `₦${plan.priceNgn.toLocaleString()}`,
          cadence: plan.durationDays === 30 ? 'per month' : `for ${plan.durationDays} days`,
          blurb: 'Unlimited practice until JAMB.',
          features: premiumFeatures,
          highlight: true,
        })),
      ]
    : demoPlans.map((plan) => ({
        id: plan.id,
        name: plan.name,
        price: plan.price,
        cadence: plan.cadence,
        blurb: plan.blurb,
        features: plan.features,
        highlight: plan.highlight,
      }))

  const currentPlan = realUser
    ? (subscriptionQuery.data?.isPremium ? subscriptionQuery.data?.subscription?.plan_code ?? 'monthly' : 'free')
    : 'free'
  const firstPaid = displayPlans.find((plan) => plan.id !== 'free')?.id ?? 'monthly'
  const [selected, setSelected] = useState(firstPaid)

  useEffect(() => {
    if (realUser && subscriptionQuery.data) {
      setSelected(subscriptionQuery.data.isPremium ? String(currentPlan) : firstPaid)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [realUser, subscriptionQuery.data])

  const plan = displayPlans.find((item) => item.id === selected) ?? displayPlans[0]

  if (realUser && subscriptionQuery.isLoading) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col pb-10 lg:max-w-5xl lg:px-8">
        <PastelHeader title="PrepKit Premium" subtitle="More mocks, full review, offline packs and insights" tone="lilac" />
        <div className="px-5 pt-4">
          <Card>
            <p className="text-sm font-bold text-ink-600">Loading plans…</p>
          </Card>
        </div>
      </main>
    )
  }

  if (realUser && subscriptionQuery.isError) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col pb-10 lg:max-w-5xl lg:px-8">
        <PastelHeader title="PrepKit Premium" subtitle="More mocks, full review, offline packs and insights" tone="lilac" />
        <div className="px-5 pt-4">
          <Card>
            <ErrorState
              title="Could not load plans"
              description="Check your connection and try again."
              onRetry={() => void subscriptionQuery.refetch()}
            />
          </Card>
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col pb-10 lg:max-w-5xl lg:px-8">
      <PastelHeader
        title="PrepKit Premium"
        subtitle="More mocks, full review, offline packs and insights"
        tone="lilac"
      />

      <div className="flex flex-col gap-4 px-5 pt-4">
        <div className="grid gap-4 lg:grid-cols-3 lg:items-start">
          {displayPlans.map((item) => {
            const active = item.id === selected
            const isCurrent = item.id === String(currentPlan)
            return (
              <div
                key={item.id}
                className="relative rounded-jf-lg p-5"
                style={{
                  background: planTone[item.id] ?? 'var(--pk-paper-50)',
                  boxShadow: 'var(--pk-soft)',
                  outline: active ? '3px solid var(--pk-line)' : undefined,
                  outlineOffset: active ? 3 : undefined,
                }}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-[18px]">{item.name}</h3>
                  {isCurrent ? <Badge tone="leaf">Current</Badge> : <Badge>{item.cadence}</Badge>}
                </div>
                <p className="num mt-1 text-[30px]">{item.price}</p>
                <p className="text-sm font-bold text-ink-900/70">{item.blurb}</p>
                <ul className="mt-3 grid gap-1.5 text-sm font-semibold">
                  {item.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-1.5">
                      <Check size={15} className="mt-0.5 flex-none" aria-hidden="true" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="chip mt-4 w-full"
                  aria-pressed={active}
                  disabled={item.id === 'free'}
                  onClick={() => setSelected(item.id)}
                >
                  {active ? 'Selected' : item.id === 'free' ? 'Free forever' : 'Choose'}
                </button>
                {item.highlight && (
                  <Sticker tone="coral" width={92} rotate={8} className="absolute -right-2 -top-4">
                    Best value
                  </Sticker>
                )}
              </div>
            )
          })}
        </div>

        <Button
          block
          disabled={selected === 'free'}
          onClick={() => navigate(`/subscription/checkout?plan=${selected}`)}
        >
          Continue with {plan?.name ?? 'Monthly'}
        </Button>

        <Card>
          <p className="lab">Payment</p>
          <p className="mt-1 text-sm font-bold text-ink-600">
            Pay securely with Paystack using bank transfer, USSD, mobile money, or card. Cancel anytime.
          </p>
        </Card>
      </div>
    </main>
  )
}
