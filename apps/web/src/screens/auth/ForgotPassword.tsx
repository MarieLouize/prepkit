import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthShell } from './AuthShell'
import { Button, Card } from '../../components/ui'
import { Input } from '../../components/primitives'
import { toast } from '../../components/Toaster'
import { requestPasswordReset } from '../../lib/auth'
import { ROUTES } from '../../routes'
import { useDebouncedValue } from '../../lib/useDebouncedValue'

export default function ForgotPassword() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formError, setFormError] = useState('')
  const [touched, setTouched] = useState(false)
  const debouncedEmail = useDebouncedValue(email)
  const validateEmail = (value: string) =>
    !value.trim() ? 'Email is required' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? 'Enter a valid email address' : ''
  const emailError = validateEmail(email)
  const showEmailError =
    debouncedEmail === email && (touched || debouncedEmail.length > 0)
      ? validateEmail(debouncedEmail)
      : ''

  async function submit() {
    setTouched(true)
    if (emailError) {
      toast.error(emailError)
      return
    }
    setLoading(true)
    setFormError('')
    try {
      await requestPasswordReset(email.trim())
      setSent(true)
      toast.success('Reset link sent')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not send the reset link'
      setFormError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <AuthShell
        emoji="📬"
        tone="var(--pk-sky-300)"
        title="Check your messages"
        subtitle={`If an account exists for ${email}, a reset link is on the way.`}
        onBack={() => navigate(ROUTES.login)}
      >
        <Card className="text-center">
          <p className="text-[32px]" aria-hidden="true">
            📬
          </p>
          <p className="mt-1 text-sm font-bold text-ink-600">
            Didn’t get it? Wait a minute, then try again.
          </p>
        </Card>
        <Button block onClick={() => setSent(false)}>
          Send again
        </Button>
        <Button block variant="neutral" onClick={() => navigate(ROUTES.login)}>
          Back to log in
        </Button>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      emoji="🔑"
      tone="var(--pk-butter-300)"
      title="Reset your password"
      subtitle="We’ll send a reset link to your email."
      onBack={() => navigate(ROUTES.login)}
    >
      <Card>
        <Input
          label="Email"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          onBlur={() => setTouched(true)}
          error={showEmailError || undefined}
          autoComplete="email"
        />
      </Card>
      {formError && (
        <p className="rounded-jf-sm border-2 border-coral-700 bg-coral-100 p-3 text-[13px] font-bold text-coral-700" role="alert">
          {formError}
        </p>
      )}
      <Button block onClick={submit} loading={loading}>
        {loading ? 'Sending…' : 'Send reset link'}
      </Button>
    </AuthShell>
  )
}
