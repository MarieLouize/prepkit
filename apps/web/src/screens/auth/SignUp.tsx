import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthShell } from './AuthShell'
import { Button, Card } from '../../components/ui'
import { Input, PasswordInput } from '../../components/primitives'
import { Check } from '../../components/icons'
import { toast } from '../../components/Toaster'
import { signInWithGoogle, signUpWithEmail } from '../../lib/auth'
import { syncAuthFromSession } from '../../lib/authSession'
import { useAuthStore } from '../../state/authStore'
import { ROUTES } from '../../routes'
import { useDebouncedValue } from '../../lib/useDebouncedValue'

export default function SignUp() {
  const navigate = useNavigate()
  const setPending = useAuthStore((state) => state.setPending)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [agree, setAgree] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formError, setFormError] = useState('')
  const [touched, setTouched] = useState({ email: false, password: false })
  const debouncedEmail = useDebouncedValue(email)
  const debouncedPassword = useDebouncedValue(password)

  const looksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  const validateEmail = (value: string) =>
    !value.trim() ? 'Email is required' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? 'Enter a valid email address' : ''
  const validatePassword = (value: string) =>
    !value ? 'Password is required' : value.length < 6 ? 'Use at least 6 characters' : ''
  const currentEmailError = validateEmail(email)
  const currentPasswordError = validatePassword(password)
  const emailError = validateEmail(debouncedEmail)
  const passwordError = validatePassword(debouncedPassword)
  const showEmailError =
    debouncedEmail === email && (touched.email || debouncedEmail.length > 0) ? emailError : ''
  const showPasswordError =
    debouncedPassword === password && (touched.password || debouncedPassword.length > 0)
      ? passwordError
      : ''
  const canSubmit = !currentEmailError && !currentPasswordError && agree && !loading

  async function submit() {
    setTouched({ email: true, password: true })
    if (!looksValid) {
      toast.error('Enter a valid email address')
      return
    }
    if (password.length < 6) {
      toast.error('Use at least 6 characters for your password')
      return
    }
    if (!agree) {
      toast.error('Please accept the terms to continue')
      return
    }
    setLoading(true)
    setFormError('')
    try {
      const data = await signUpWithEmail(email.trim(), password)
      if (data.session) {
        await syncAuthFromSession(data.session)
        const setupComplete = useAuthStore.getState().setupComplete
        toast.success('Account created')
        navigate(setupComplete ? ROUTES.home : ROUTES.onboardingIdentity, { replace: true })
      } else {
        setPending(email.trim())
        toast.success('Check your email to confirm your account')
        navigate(ROUTES.verify)
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not create your account'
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

  return (
    <AuthShell
      emoji="🌱"
      tone="var(--pk-lime-300)"
      title="Create your account"
      subtitle="Use your email to start. We’ll confirm it before you begin."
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
          placeholder="At least 6 characters"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
          error={showPasswordError || undefined}
          autoComplete="new-password"
        />
        <button
          type="button"
          aria-pressed={agree}
          onClick={() => setAgree((value) => !value)}
          className="flex items-center gap-2.5 rounded-jf-md border-2 border-line p-3 text-left"
          style={{
            background: agree ? 'var(--pk-mint-100)' : 'var(--pk-paper-50)',
            boxShadow: agree ? 'none' : '0 2px 0 var(--pk-line)',
          }}
        >
          <span
            className="grid h-5 w-5 flex-none place-items-center rounded-[6px] border-2 border-line bg-paper-50"
            aria-hidden="true"
          >
            {agree && <Check size={13} strokeWidth={3} />}
          </span>
          <span className="text-[13px] font-bold">I agree to the Terms & Privacy</span>
        </button>
      </Card>

      {formError && (
        <p className="rounded-jf-sm border-2 border-coral-700 bg-coral-100 p-3 text-[13px] font-bold text-coral-700" role="alert">
          {formError}
        </p>
      )}

      <div className="grid gap-2">
        <Button block onClick={submit} disabled={!canSubmit} loading={loading}>
          {loading ? 'Creating account…' : 'Create account'}
        </Button>
        <p className="text-center text-[12px] font-bold text-ink-600">
          No card required · Works offline after first load
        </p>
      </div>

      <div className="flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-cream-300" />
        <span className="lab">or</span>
        <span className="h-px flex-1 bg-cream-300" />
      </div>

      <Button block variant="neutral" onClick={google}>
        Continue with Google
      </Button>

      <p className="text-center text-sm font-bold text-ink-600">
        Already have an account?{' '}
        <button type="button" className="lnk" onClick={() => navigate(ROUTES.login)}>
          Log in
        </button>
      </p>
    </AuthShell>
  )
}
