import { useNavigate } from 'react-router-dom'
import { Button, Card } from '../../components/ui'
import { Badge, PageHeader } from '../../components/primitives'

export default function SettingsAbout() {
  const navigate = useNavigate()

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-2xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <PageHeader
        title="About PrepKit"
        subtitle="Direction under anxiety."
        backLabel="Settings"
        onBack={() => navigate('/settings')}
      />

      <Card>
        <div className="flex items-center justify-between">
          <span className="lab">Version</span>
          <Badge>0.1.0 · S6</Badge>
        </div>
        <p className="mt-2 text-sm text-ink-600">
          PrepKit tells you where the marks are, teaches what repeats, and proves readiness on a
          realistic CBT simulator — offline-first, on affordable phones.
        </p>
      </Card>

      <Card>
        <p className="lab">The approach</p>
        <p className="mt-1 text-sm text-ink-600">
          Understanding first, not rote. Repeated Topics focuses your effort, spaced review makes it
          stick, and mocks turn knowledge into exam confidence.
        </p>
      </Card>

      <Card>
        <p className="lab">Legal & more</p>
        <div className="mt-2 grid gap-2">
          <Button block variant="neutral" onClick={() => navigate('/help')}>
            Help & support
          </Button>
          <Button block variant="neutral" onClick={() => navigate('/legal/privacy')}>
            Privacy policy
          </Button>
          <Button block variant="neutral" onClick={() => navigate('/legal/terms')}>
            Terms of use
          </Button>
          <Button block variant="neutral" onClick={() => navigate('/disclaimer')}>
            Disclaimer
          </Button>
          <Button block variant="neutral" onClick={() => navigate('/changelog')}>
            What’s new
          </Button>
        </div>
      </Card>

      <p className="text-center text-[11px] text-ink-600">
        Not affiliated with JAMB, WAEC or NECO. Exam facts are verified before release.
      </p>
    </main>
  )
}
