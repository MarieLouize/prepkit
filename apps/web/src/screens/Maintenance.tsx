import { Button } from '../components/ui'
import SystemShell from '../components/SystemShell'
import { Clock, RefreshCw } from '../components/icons'

export default function Maintenance() {
  return (
    <SystemShell
      eyebrow="Scheduled maintenance"
      title="We will be right back"
      description="PrepKit is getting a quick upgrade. Your streak and progress are safe."
      icon={<Clock size={38} aria-hidden="true" />}
    >
      <p className="text-center text-sm font-bold text-ink-600 lg:text-left">
        Back in about 30 minutes.
      </p>
      <Button block onClick={() => window.location.reload()}>
        <RefreshCw size={18} aria-hidden="true" />
        Check again
      </Button>
    </SystemShell>
  )
}
