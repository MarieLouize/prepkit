import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthShell } from './AuthShell'
import { Button, Card } from '../../components/ui'
import { Input, PasswordInput } from '../../components/primitives'
import { toast } from '../../components/Toaster'
import { signInWithEmail, signInWithGoogle } from '../../lib/auth'
import { syncAuthFromSession } from '../../lib/authSession'
import { useAuthStore } from '../../state/authStore'
import { ROUTES } from '../../routes'
import { useDebouncedValue } from '../../lib/useDebouncedValue'

export default function Login() {
  const navigate = useNavigate()
  const loginDemo = useAuthStore((state) => state.loginDemo)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [formError, setFormError] = useState('')
  const [touched, setTouched] = useState({ email: false, password: false })
  const debouncedEmail = useDebouncedValue(email)
  const debouncedPassword = useDebouncedValue(password)

  const validateEmail = (value: string) =>
    !value.trim() ? 'Email is required' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? 'Enter a valid email address' : ''
  const validatePassword = (value: string) => (!value ? 'Password is required' : '')
  const emailError = validateEmail(email)
  const passwordError = validatePassword(password)
  const showEmailError =
    debouncedEmail === email &&
    (touched.email || debouncedEmail.length > 0) &&
    validateEmail(debouncedEmail)
  const showPasswordError =
    debouncedPassword === password &&
    (touched.password || debouncedPassword.length > 0) &&
    validatePassword(debouncedPassword)

  async function submit() {
    setTouched({ email: true, password: true })
    if (emailError || passwordError) {
      toast.error(emailError || passwordError)
      return
    }
    setLoading(true)
    setFormError('')
    try {
      const data = await signInWithEmail(email.trim(), password)
      await syncAuthFromSession(data.session)
      const setupComplete = useAuthStore.getState().setupComplete
      toast.success('Welcome back')
      navigate(setupComplete ? ROUTES.home : ROUTES.onboardingIdentity, { replace: true })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not sign you in'
      setFormError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  async function google() {
    try {
      await signInWithGoogle()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Google sign-in is not available')
    }
  }

  function demo() {
    loginDemo()
    navigate(ROUTES.home)
  }

  return (
    <AuthShell
      emoji="👋"
      tone="var(--pk-mint-300)"
      title="Welcome back"
      subtitle="Pick up where you left off."
      backLabel="Welcome"
      onBack={() => navigate(ROUTES.welcome)}
    >
      <Card className="grid gap-3">
        <Input
          label="Email"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
          error={showEmailError || undefined}
          autoComplete="email"
        />
        <PasswordInput
          label="Password"
          placeholder="Your password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
          error={showPasswordError || undefined}
          autoComplete="current-password"
        />
        <button
          type="button"
          className="lnk justify-self-start"
          onClick={() => navigate(ROUTES.forgotPassword)}
        >
          Forgot password?
        </button>
      </Card>

      {formError && (
        <p className="rounded-jf-sm border-2 border-coral-700 bg-coral-100 p-3 text-[13px] font-bold text-coral-700" role="alert">
          {formError}
        </p>
      )}

      <Button block onClick={submit} loading={loading}>
        {loading ? 'Logging in…' : 'Log in'}
      </Button>

      <div className="flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-cream-300" />
        <span className="lab">or</span>
        <span className="h-px flex-1 bg-cream-300" />
      </div>

      <Button block variant="neutral" onClick={google}>
        Continue with Google
      </Button>

      <Card style={{ background: 'var(--pk-butter-300)' }}>
        <p className="flex items-center gap-2 text-[14px] font-extrabold">
          <span aria-hidden="true">✨</span> Just looking around?
        </p>
        <p className="mt-0.5 text-[12px] font-bold text-ink-900/70">
          Explore PrepKit with sample data stored on this device.
        </p>
        <div className="mt-2">
          <Button block variant="secondary" onClick={demo}>
            Use demo account
          </Button>
        </div>
      </Card>

      <p className="text-center text-sm font-bold text-ink-600">
        New to PrepKit?{' '}
        <button type="button" className="lnk" onClick={() => navigate(ROUTES.signup)}>
          Create an account
        </button>
      </p>
    </AuthShell>
  )
}
