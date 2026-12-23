import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card } from '../components/ui'
import { Badge, ConfirmDialog, ErrorState, PageHeader, toast } from '../components/primitives'
import { api } from '../lib/api'
import { useAuthStore } from '../state/authStore'

export default function SubscriptionManage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  const subscriptionQuery = useQuery({
    queryKey: ['subscription'],
    queryFn: api.subscription.get,
    enabled: realUser,
  })
  const data = subscriptionQuery.data
  const paid = Boolean(data?.isPremium)

  async function cancel() {
    if (!realUser) {
      toast.success('Subscription cancelled (demo).')
      setCancelOpen(false)
      return
    }
    setCancelling(true)
    try {
      await api.subscription.cancel()
      toast.success('Subscription cancelled. You keep access until renewal.')
      setCancelOpen(false)
      void queryClient.invalidateQueries({ queryKey: ['subscription'] })
      void queryClient.invalidateQueries({ queryKey: ['me'] })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not cancel subscription')
    } finally {
      setCancelling(false)
    }
  }

  if (realUser && subscriptionQuery.isLoading) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-2xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
        <PageHeader title="Manage subscription" subtitle="Your plan and billing." backLabel="Subscription" onBack={() => navigate('/settings/subscription')} />
        <Card>
          <p className="text-sm font-bold text-ink-600">Loading subscription…</p>
        </Card>
      </main>
    )
  }

  if (realUser && subscriptionQuery.isError) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-2xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
        <PageHeader title="Manage subscription" subtitle="Your plan and billing." backLabel="Subscription" onBack={() => navigate('/settings/subscription')} />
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
        title="Manage subscription"
        subtitle="Your plan and billing."
        backLabel="Subscription"
        onBack={() => navigate('/settings/subscription')}
      />

      <Card>
        <div className="flex items-center justify-between">
          <span className="lab">Plan</span>
          <Badge tone={paid ? 'leaf' : 'neutral'}>{paid ? 'Premium' : 'Free'}</Badge>
        </div>
        <h2 className="mt-2 font-sans text-[26px]">
          {paid && data ? `₦${data.priceNgn.toLocaleString()}` : '₦0'}
        </h2>
        <p className="text-sm font-bold text-ink-600">
          {paid ? 'per billing period' : 'forever'}
        </p>
        <p className="mt-2 text-sm text-ink-600">
          {paid && data?.subscriptionExpiresAt
            ? `Access until ${new Date(data.subscriptionExpiresAt).toLocaleDateString()}${data.cancelAtPeriodEnd ? ' · will not renew' : ' · renews automatically'}`
            : 'No renewal. Upgrade for unlimited practice.'}
        </p>
      </Card>

      <Button block variant="neutral" onClick={() => navigate('/subscription')}>
        {paid ? 'Change plan' : 'See plans'}
      </Button>

      {paid && !data?.cancelAtPeriodEnd && (
        <Button block variant="secondary" onClick={() => setCancelOpen(true)}>
          Cancel subscription
        </Button>
      )}

      <Card>
        <p className="lab">Payment history</p>
        {realUser && (data?.transactions.length ?? 0) > 0 ? (
          <div className="mt-2 grid gap-2 text-sm">
            {(data?.transactions ?? []).map((txn, index) => (
              <div
                key={txn.reference}
                className={`flex items-center justify-between ${index < (data?.transactions.length ?? 0) - 1 ? 'border-b-2 border-cream-200 pb-2' : ''}`}
              >
                <div>
                  <span className="block">{txn.plan_code}</span>
                  <span className="text-[11px] font-bold text-ink-600">
                    {new Date(txn.paid_at ?? txn.created_at).toLocaleDateString()} · {txn.status}
                  </span>
                </div>
                <span className="font-bold">₦{((txn.amount_kobo ?? 0) / 100).toLocaleString()}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm font-bold text-ink-600">No payments yet.</p>
        )}
      </Card>

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Cancel subscription?"
        description="You will keep Premium until the end of the current period."
        confirmLabel={cancelling ? 'Cancelling…' : 'Cancel plan'}
        confirmLoading={cancelling}
        cancelLabel="Keep Premium"
        destructive
        onConfirm={() => void cancel()}
      />
    </main>
  )
}
