import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui'
import SystemShell from '../components/SystemShell'
import { Home, Lock, Star } from '../components/icons'
import { ROUTES } from '../routes'

export default function Unauthorized() {
  const navigate = useNavigate()
  return (
    <SystemShell
      eyebrow="403"
      title="This area is locked"
      description="You do not have access to this screen. If it is a Premium feature, upgrade to continue."
      icon={<Lock size={38} aria-hidden="true" />}
    >
      <Button block onClick={() => navigate(ROUTES.subscription)}>
        <Star size={18} aria-hidden="true" />
        See plans
      </Button>
      <Button block variant="neutral" onClick={() => navigate(ROUTES.home)}>
        <Home size={18} aria-hidden="true" />
        Go home
      </Button>
    </SystemShell>
  )
}
