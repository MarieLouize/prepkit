import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui'
import { Disclosure } from '../components/primitives'
import SystemShell from '../components/SystemShell'
import { AlertTriangle, Home, RefreshCw } from '../components/icons'
import { ROUTES } from '../routes'

export default function ErrorPage() {
  const navigate = useNavigate()
  return (
    <SystemShell
      eyebrow="Something broke"
      title="Easy does it"
      description="An unexpected error stopped this screen. Your progress is safe."
      icon={<AlertTriangle size={38} aria-hidden="true" />}
    >
      <Disclosure question="Technical details">
        <pre className="overflow-x-auto rounded-jf-sm bg-ink-900 p-3 text-[11px] text-cream-100">
          PrepKitError: unexpected state
        </pre>
      </Disclosure>

      <Button block onClick={() => window.location.reload()}>
        <RefreshCw size={18} aria-hidden="true" />
        Try again
      </Button>
      <Button block variant="neutral" onClick={() => navigate(ROUTES.home)}>
        <Home size={18} aria-hidden="true" />
        Go home
      </Button>
    </SystemShell>
  )
}
