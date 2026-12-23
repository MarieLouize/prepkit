import { useNavigate } from 'react-router-dom'
import { Button, Card } from '../../components/ui'
import { Disclosure, PageHeader, toast } from '../../components/primitives'
import { faqs } from '../../data/account'

export default function SettingsHelp() {
  const navigate = useNavigate()

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-2xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <PageHeader
        title="Help & support"
        subtitle="Answers first, humans when needed."
        backLabel="Settings"
        onBack={() => navigate('/settings')}
      />

      <Card>
        <p className="lab">FAQ</p>
        <div className="mt-2 grid gap-2">
          {faqs.map((faq) => (
            <Disclosure key={faq.question} question={faq.question}>
              <p>{faq.answer}</p>
            </Disclosure>
          ))}
        </div>
      </Card>

      <Card>
        <p className="lab">Still stuck?</p>
        <p className="mt-1 text-sm text-ink-600">
          Send a bug report or message support. We read everything.
        </p>
        <div className="mt-3 grid gap-2">
          <Button block onClick={() => navigate('/feedback')}>
            Report a bug
          </Button>
          <Button
            block
            variant="neutral"
            onClick={() => {
              void navigator.clipboard
                .writeText('support@prepkit.app')
                .then(() => toast.success('Support email copied'))
                .catch(() => toast.error('Could not copy support email'))
            }}
          >
            Copy support email
          </Button>
        </div>
      </Card>

      <Button block variant="neutral" onClick={() => navigate('/settings/about')}>
        About PrepKit
      </Button>
    </main>
  )
}
