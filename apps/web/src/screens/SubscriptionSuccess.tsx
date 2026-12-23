import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { BackLink, Button, Card, Sticker } from '../components/ui'
import { Check } from '../components/icons'
import { plans } from '../data/mock'
import type { PlanId } from '../state/settingsStore'
import { api } from '../lib/api'
import { useAuthStore } from '../state/authStore'

export default function SubscriptionSuccess() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const queryClient = useQueryClient()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const planId = (params.get('plan') ?? 'monthly') as PlanId
  const plan = plans.find((item) => item.id === planId) ?? plans[1]
  const reference = params.get('reference') ?? params.get('trxref')
  const [state, setState] = useState<'loading' | 'success' | 'error'>(
    realUser ? 'loading' : 'success',
  )
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!realUser) return
    if (!reference) {
      setState('error')
      setMessage('Missing payment reference.')
      return
    }
    let cancelled = false
    void api.subscription
      .verify(reference)
      .then((result) => {
        if (cancelled) return
        if (result.paid) {
          setState('success')
          void queryClient.invalidateQueries({ queryKey: ['subscription'] })
          void queryClient.invalidateQueries({ queryKey: ['me'] })
          void queryClient.invalidateQueries({ queryKey: ['progress'] })
        } else {
          setState('error')
          setMessage('Payment was not completed yet. If you paid, wait a moment and reload.')
        }
      })
      .catch((error) => {
        if (cancelled) return
        setState('error')
        setMessage(error instanceof Error ? error.message : 'Could not verify payment.')
      })
    return () => {
      cancelled = true
    }
  }, [queryClient, realUser, reference])

  if (state === 'loading') {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
        <BackLink label="Settings" onClick={() => navigate('/settings')} />
        <Card>
          <p className="text-sm font-bold text-ink-600">Verifying your payment…</p>
        </Card>
      </main>
    )
  }

  if (state === 'error') {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
        <BackLink label="Settings" onClick={() => navigate('/settings')} />
        <Card>
          <h1 className="text-[22px]">Payment not confirmed</h1>
          <p className="mt-1 text-sm font-bold text-ink-600">{message}</p>
          <div className="mt-3 grid gap-2">
            <Button block onClick={() => navigate('/subscription/manage')}>
              Check subscription
            </Button>
            <Button block variant="neutral" onClick={() => navigate('/subscription')}>
              Back to plans
            </Button>
          </div>
        </Card>
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
      <BackLink label="Settings" onClick={() => navigate('/settings')} />

      <section
        className="relative p-5 text-center"
        style={{ background: 'var(--pk-lime-300)', borderRadius: 'var(--pk-r-xl)' }}
      >
        <div
          className="mx-auto grid h-16 w-16 place-items-center rounded-full border-2 border-line"
          style={{ background: 'var(--pk-mint-300)' }}
        >
          <Check size={30} aria-hidden="true" />
        </div>
        <h1 className="mt-3 text-[26px]">You’re in</h1>
        <p className="mt-1 text-sm font-bold text-ink-900/70">
          {realUser
            ? `Payment confirmed${reference ? ` · ${reference}` : ''}`
            : `${plan?.name ?? 'Monthly'} · ${plan?.price ?? '₦1,500'} ${plan?.cadence ?? 'per month'}`}
        </p>
        <Sticker tone="butter" width={92} rotate={9} className="absolute -right-2 -top-3">
          Unlocked
        </Sticker>
      </section>

      <Card>
        <p className="lab">Unlocked now</p>
        <ul className="mt-2 grid gap-1.5 text-sm font-semibold">
          <li className="flex items-start gap-1.5">
            <Check size={15} className="mt-0.5" aria-hidden="true" /> Unlimited mocks and full review
          </li>
          <li className="flex items-start gap-1.5">
            <Check size={15} className="mt-0.5" aria-hidden="true" /> Offline Biology and English packs
          </li>
          <li className="flex items-start gap-1.5">
            <Check size={15} className="mt-0.5" aria-hidden="true" /> Precise predicted score and insights
          </li>
        </ul>
      </Card>

      <Button block onClick={() => navigate('/subscription/manage')}>
        Manage subscription
      </Button>
      <Button block variant="neutral" onClick={() => navigate('/home')}>
        Start learning
      </Button>
    </main>
  )
}
