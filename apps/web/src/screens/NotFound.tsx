import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui'
import SystemShell from '../components/SystemShell'
import { CircleHelp, Home, Search } from '../components/icons'
import { ROUTES } from '../routes'

export default function NotFound() {
  const navigate = useNavigate()
  return (
    <SystemShell
      eyebrow="Error 404"
      title="This page wandered off"
      description="The link may be broken, or the page may have moved."
      icon={<CircleHelp size={38} aria-hidden="true" />}
    >
      <Button block onClick={() => navigate(ROUTES.home)}>
        <Home size={18} aria-hidden="true" />
        Go home
      </Button>
      <Button block variant="neutral" onClick={() => navigate(ROUTES.gallery)}>
        <Search size={18} aria-hidden="true" />
        Browse screens
      </Button>
    </SystemShell>
  )
}
