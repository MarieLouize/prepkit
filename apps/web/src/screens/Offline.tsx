import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui'
import SystemShell from '../components/SystemShell'
import { BookOpen, Home, ListChecks, RefreshCw, WifiOff } from '../components/icons'
import { ROUTES } from '../routes'

export default function Offline() {
  const navigate = useNavigate()
  return (
    <SystemShell
      eyebrow="No connection"
      title="You are offline"
      description="Downloaded packs and recent progress still work. Changes sync when you reconnect."
      icon={<WifiOff size={38} aria-hidden="true" />}
    >
      <Button block onClick={() => navigate(ROUTES.home)}>
        <Home size={18} aria-hidden="true" />
        Open Home
      </Button>
      <Button block variant="neutral" onClick={() => navigate(ROUTES.marksMap)}>
        <BookOpen size={18} aria-hidden="true" />
        Repeated Topics
      </Button>
      <Button block variant="neutral" onClick={() => navigate(ROUTES.reviewQueue)}>
        <ListChecks size={18} aria-hidden="true" />
        Review queue
      </Button>
      <Button block variant="secondary" onClick={() => window.location.reload()}>
        <RefreshCw size={18} aria-hidden="true" />
        Try again
      </Button>
    </SystemShell>
  )
}
