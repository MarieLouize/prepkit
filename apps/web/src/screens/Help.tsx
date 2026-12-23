import { useNavigate } from 'react-router-dom'
import { Button, Card } from '../components/ui'
import { Disclosure, PageHeader, toast } from '../components/primitives'
import { faqs } from '../data/account'
import { useAuthStore } from '../state/authStore'

export default function Help() {
  const navigate = useNavigate()
  const status = useAuthStore((state) => state.status)
  const authenticated = status === 'authenticated'
  const home = authenticated ? '/home' : '/welcome'

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 px-5 pb-10 pt-5 lg:max-w-5xl lg:gap-6 lg:px-8">
      <PageHeader
        title="Help & support"
        subtitle="Answers first, humans when needed."
        backLabel="Back"
        onBack={() => navigate(home)}
      />

      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
        <Card>
          <p className="lab">Frequently asked</p>
          <div className="mt-2 grid gap-2">
            {faqs.map((faq) => (
              <Disclosure key={faq.question} question={faq.question}>
                <p>{faq.answer}</p>
              </Disclosure>
            ))}
          </div>
        </Card>

        <div className="flex flex-col gap-5">
          <Card>
            <p className="lab">Contact us</p>
            <p className="mt-1 text-sm text-ink-600">
              Send a bug report or message support. We read everything.
            </p>
            <div className="mt-3 grid gap-2">
              <Button
                block
                onClick={() => navigate(authenticated ? '/feedback' : '/login')}
              >
                Report a bug
              </Button>
              <Button
                block
                variant="neutral"
                onClick={() => toast.success('Support email copied (mock)')}
              >
                Email support
              </Button>
            </div>
          </Card>

          <Card>
            <p className="lab">Quick links</p>
            <div className="mt-2 grid gap-2">
              <Button block variant="neutral" onClick={() => navigate('/about')}>
                About PrepKit
              </Button>
              <Button block variant="neutral" onClick={() => navigate('/legal/privacy')}>
                Privacy policy
              </Button>
              <Button block variant="neutral" onClick={() => navigate('/legal/terms')}>
                Terms of use
              </Button>
              <Button block variant="neutral" onClick={() => navigate('/changelog')}>
                What’s new
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </main>
  )
}
