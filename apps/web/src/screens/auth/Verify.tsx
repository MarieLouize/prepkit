import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthShell } from './AuthShell'
import { Button, Card } from '../../components/ui'
import { Input } from '../../components/primitives'
import { toast } from '../../components/Toaster'
import { currentSession, resendSignUpEmail, verifySignUpOtp } from '../../lib/auth'
import { syncAuthFromSession } from '../../lib/authSession'
import { useAuthStore } from '../../state/authStore'
import { ROUTES } from '../../routes'

export default function Verify() {
  const navigate = useNavigate()
  const identifier = useAuthStore((state) => state.identifier)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [seconds, setSeconds] = useState(30)
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    if (seconds <= 0) return
    const id = window.setTimeout(() => setSeconds((value) => value - 1), 1000)
    return () => window.clearTimeout(id)
  }, [seconds])

  async function submit() {
    if (code.replace(/\D/g, '').length !== 6) {
      setError('Enter the 6-digit code')
      return
    }
    if (!identifier) {
      setError('Start signup again so we know where to send your code')
      return
    }
    setError('')
    setLoading(true)
    try {
      const data = await verifySignUpOtp(identifier, code)
      if (!data.session) {
        setError('That code was accepted, but no session was created. Try the link in your email.')
        return
      }
      await syncAuthFromSession(data.session)
      const setupComplete = useAuthStore.getState().setupComplete
      toast.success('Verified. Let us set up your plan.')
      navigate(setupComplete ? ROUTES.home : ROUTES.onboardingIdentity, { replace: true })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'That code is invalid or expired. You can also open the link in your email.',
      )
    } finally {
      setLoading(false)
    }
  }

  async function resend() {
    if (resending) return
    if (!identifier) {
      toast.error('Start signup again so we can resend the email')
      return
    }
    setResending(true)
    try {
      await resendSignUpEmail(identifier)
      setSeconds(30)
      toast.success('Confirmation email sent')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not resend the email')
    } finally {
      setResending(false)
    }
  }

  async function checkConfirmed() {
    if (checking) return
    setChecking(true)
    try {
      const session = await currentSession()
      if (!session) {
        toast.error('No confirmed session yet. Check your inbox and try again.')
        return
      }
      await syncAuthFromSession(session)
      const setupComplete = useAuthStore.getState().setupComplete
      navigate(setupComplete ? ROUTES.home : ROUTES.onboardingIdentity, { replace: true })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not check your session')
    } finally {
      setChecking(false)
    }
  }

  return (
    <AuthShell
      emoji="📩"
      tone="var(--pk-sky-300)"
      title="Check your messages"
      subtitle={`We sent a confirmation to ${identifier || 'your email'}.`}
      onBack={() => navigate(ROUTES.login)}
    >
      <Card className="grid gap-3">
        <Input
          label="6-digit code"
          inputMode="numeric"
          maxLength={6}
          placeholder="123456"
          value={code}
          className="h-16 text-center text-[24px] font-extrabold tracking-[0.4em]"
          onChange={(event) => {
            setCode(event.target.value.replace(/\D/g, ''))
            setError('')
          }}
          error={error}
          hint="Or open the confirmation link in your email."
        />
        <div className="flex items-center justify-between gap-2">
          <button type="button" className="lnk" onClick={() => navigate(ROUTES.login)}>
            Change email
          </button>
          <button type="button" className="lnk" disabled={seconds > 0 || resending} onClick={() => void resend()}>
            {resending
              ? 'Sending…'
              : seconds > 0
                ? `Resend in 0:${String(seconds).padStart(2, '0')}`
                : 'Resend email'}
          </button>
        </div>
      </Card>

      <Button block onClick={submit} disabled={code.length !== 6} loading={loading}>
        {loading ? 'Verifying…' : 'Verify and continue'}
      </Button>
      <Button block variant="neutral" loading={checking} onClick={() => void checkConfirmed()}>
        I opened the email link
      </Button>
    </AuthShell>
  )
}
