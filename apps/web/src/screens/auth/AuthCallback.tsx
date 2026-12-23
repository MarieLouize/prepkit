import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import { AuthShell } from './AuthShell'
import { Button } from '../../components/ui'
import { currentSession, exchangeCodeForSession } from '../../lib/auth'
import { syncAuthFromSession } from '../../lib/authSession'
import { useAuthStore } from '../../state/authStore'
import { ROUTES } from '../../routes'

export default function AuthCallback() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const code = params.get('code')
  const errorDescription = params.get('error_description')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function complete() {
      if (errorDescription) {
        if (!cancelled) setFailed(true)
        return
      }
      try {
        if (code) await exchangeCodeForSession(code)
      } catch {
        // Fall through: the SDK may already have a session from the URL hash.
      }
      try {
        const session = await currentSession()
        if (!session) {
          if (!cancelled) setFailed(true)
          return
        }
        await syncAuthFromSession(session)
        if (cancelled) return
        const setupComplete = useAuthStore.getState().setupComplete
        navigate(setupComplete ? ROUTES.home : ROUTES.onboardingIdentity, { replace: true })
      } catch {
        if (!cancelled) setFailed(true)
      }
    }

    void complete()
    return () => {
      cancelled = true
    }
  }, [code, errorDescription, navigate])

  if (failed) {
    return (
      <AuthShell
        emoji="⚠️"
        tone="var(--pk-coral-300)"
        title="Sign-in link expired"
        subtitle="That link could not be used. Request a new one and try again."
      >
        <Button block onClick={() => navigate(ROUTES.login, { replace: true })}>
          Back to log in
        </Button>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      emoji="🔄"
      tone="var(--pk-mint-300)"
      title="Signing you in"
      subtitle="Restoring your PrepKit session."
    >
      <div className="grid place-items-center gap-3 py-8 text-center">
        <span
          className="grid h-14 w-14 place-items-center rounded-full border-2 border-line"
          style={{ background: 'var(--pk-mint-300)' }}
        >
          <LoaderCircle size={26} className="animate-spin text-ink-900" aria-label="Signing in" />
        </span>
        <p className="text-sm font-bold text-ink-600">This only takes a moment.</p>
      </div>
    </AuthShell>
  )
}
