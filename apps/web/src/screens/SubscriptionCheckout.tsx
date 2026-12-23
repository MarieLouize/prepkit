import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Button, Card } from '../components/ui'
import { PageHeader, toast } from '../components/primitives'
import { api } from '../lib/api'
import { useAuthStore } from '../state/authStore'

export default function SubscriptionCheckout() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const planCode = params.get('plan') ?? 'monthly'
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')

  const subscriptionQuery = useQuery({
    queryKey: ['subscription'],
    queryFn: api.subscription.get,
    enabled: realUser,
  })

  const plan = subscriptionQuery.data?.plans.find((item) => item.code === planCode)
  const price = plan ? `₦${plan.priceNgn.toLocaleString()}` : '₦3,000'
  const cadence = plan
    ? plan.durationDays === 30
      ? 'per month'
      : `for ${plan.durationDays} days`
    : 'per month'

  async function pay() {
    if (processing) return
    setProcessing(true)
    setError('')
    try {
      if (realUser) {
        const checkout = await api.subscription.checkout(planCode)
        window.location.assign(checkout.authorizationUrl)
        return
      }
      toast.success('Payment confirmed (demo)')
      navigate(`/subscription/success?plan=${planCode}`, { replace: true })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not start checkout'
      setError(message)
      toast.error(message)
      setProcessing(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-2xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <PageHeader
        title="Checkout"
        subtitle="Confirm your plan and pay."
        backLabel="Plans"
        onBack={() => navigate('/subscription')}
      />

      <Card>
        <div className="flex items-center justify-between">
          <span className="lab">Plan</span>
          <span className="font-sans text-[20px]">{plan?.name ?? 'PrepKit Premium'}</span>
        </div>
        <div className="mt-2 flex items-center justify-between text-sm font-bold text-ink-600">
          <span>{cadence}</span>
          <span className="font-sans text-[22px] text-ink-900">{price}</span>
        </div>
      </Card>

      <Card>
        <p className="lab">Payment</p>
        <p className="mt-2 text-sm text-ink-600">
          {realUser
            ? 'You will be redirected to Paystack to complete payment securely. After payment, you will return here to confirm your subscription.'
            : 'Demo checkout activates the plan locally without charging a payment method.'}
        </p>
      </Card>

      {error && (
        <p className="text-[13px] font-bold text-coral-700" role="alert">
          {error}
        </p>
      )}

      <Button block loading={processing} onClick={() => void pay()}>
        {processing ? 'Opening Paystack…' : `Pay ${price}`}
      </Button>
    </main>
  )
}
