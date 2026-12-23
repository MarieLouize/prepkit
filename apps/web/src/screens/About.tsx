import { useNavigate } from 'react-router-dom'
import { Button, Card } from '../components/ui'
import { PageHeader } from '../components/primitives'
import { BookOpen, Map, Shield, Target } from '../components/icons'
import { useAuthStore } from '../state/authStore'

const pillars = [
  {
    Icon: Map,
    title: 'Direction, not guesswork',
    body: 'Repeated Topics shows which topics JAMB asks most often, so your effort goes where the marks are.',
  },
  {
    Icon: BookOpen,
    title: 'Understanding first',
    body: 'Short lessons explain the why, with common traps called out. Spaced review makes it stick.',
  },
  {
    Icon: Target,
    title: 'Proof of readiness',
    body: 'Realistic CBT mocks predict your score and show exactly what to fix next.',
  },
]

export default function About() {
  const navigate = useNavigate()
  const status = useAuthStore((state) => state.status)
  const authenticated = status === 'authenticated'
  const home = authenticated ? '/home' : '/welcome'

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 px-5 pb-10 pt-5 lg:max-w-6xl lg:gap-6 lg:px-8">
      <PageHeader
        title="About PrepKit"
        subtitle="Direction under anxiety."
        backLabel="Back"
        onBack={() => navigate(home)}
      />

      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
        <div className="flex flex-col gap-5">
          <Card>
            <p className="lab">The problem</p>
            <p className="mt-2 text-sm text-ink-600">
              Nigerian exam candidates are anxious, time-poor and priced out of good tutoring. Most
              apps feed them endless past questions without telling them where to start.
            </p>
          </Card>
          <Card>
            <p className="lab">Our approach</p>
            <p className="mt-2 text-sm text-ink-600">
              PrepKit combines a past-question concentration map with understanding-first lessons,
              spaced review and realistic mocks. It is calm, offline-first and built for affordable
              phones.
            </p>
          </Card>
          <Card>
            <p className="lab">Independence</p>
            <p className="mt-2 text-sm text-ink-600">
              PrepKit is not affiliated with JAMB, WAEC or NECO. We verify exam facts carefully and
              publish corrections when needed.
            </p>
          </Card>
        </div>

        <div className="flex flex-col gap-5">
          <div className="grid gap-3">
            {pillars.map(({ Icon, title, body }) => (
              <Card key={title}>
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 flex-none place-items-center rounded-full border-2 border-line bg-cream-200">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-sans text-[17px] text-ink-900">{title}</p>
                    <p className="mt-1 text-sm text-ink-600">{body}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Card>
            <p className="lab">Explore</p>
            <div className="mt-2 grid gap-2">
              <Button block variant="neutral" onClick={() => navigate('/help')}>
                Help & support
              </Button>
              <Button block variant="neutral" onClick={() => navigate('/legal/privacy')}>
                <Shield size={16} aria-hidden="true" />
                Privacy policy
              </Button>
              <Button block variant="neutral" onClick={() => navigate('/legal/terms')}>
                Terms of use
              </Button>
              <Button block variant="neutral" onClick={() => navigate('/disclaimer')}>
                Disclaimer
              </Button>
              {authenticated && (
                <Button block variant="neutral" onClick={() => navigate('/feedback')}>
                  Send feedback
                </Button>
              )}
            </div>
          </Card>
        </div>
      </div>

      <p className="text-center text-[11px] text-ink-600">
        Made for Nigerian candidates. Offline-first by design.
      </p>
    </main>
  )
}
