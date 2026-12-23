import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card } from '../components/ui'
import {
  Input,
  PageHeader,
  SegmentedControl,
  Textarea,
  toast,
} from '../components/primitives'
import { Check } from '../components/icons'
import { useAuthStore } from '../state/authStore'
import { api } from '../lib/api'

type FeedbackType = 'Bug' | 'Suggestion' | 'Complaint' | 'Other'

export default function Feedback() {
  const navigate = useNavigate()
  const userEmail = useAuthStore((state) => state.userEmail)
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const [busy, setBusy] = useState(false)
  const [type, setType] = useState<FeedbackType>('Bug')
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState(userEmail ?? '')
  const [sent, setSent] = useState(false)

  async function send() {
    if (message.trim().length < 10) {
      toast.error('Please add a little more detail')
      return
    }
    if (busy) return
    setBusy(true)
    try {
      if (realUser) {
        await api.analytics.record([
          {
            name: 'feedback.submitted',
            properties: {
              type,
              message: message.trim(),
              email: email.trim(),
              page: window.location.pathname,
            },
          },
        ])
      }
      setSent(true)
      toast.success('Feedback sent. Thank you!')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not send feedback')
    } finally {
      setBusy(false)
    }
  }

  if (sent) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
        <PageHeader
          title="Feedback"
          subtitle="Thank you for helping PrepKit improve."
          backLabel="Help"
          onBack={() => navigate('/help')}
        />
        <Card className="text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border-2 border-line bg-mint-300">
            <Check size={30} aria-hidden="true" />
          </div>
          <h1 className="mt-3 text-[24px]">Message received</h1>
          <p className="mt-1 text-sm text-ink-600">
            We read every note. If we need more detail, we will reach out.
          </p>
          <div className="mt-4 grid gap-2">
            <Button
              block
              onClick={() => {
                setSent(false)
                setMessage('')
              }}
            >
              Send another
            </Button>
            <Button block variant="neutral" onClick={() => navigate('/home')}>
              Back home
            </Button>
          </div>
        </Card>
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-10 pt-5 lg:max-w-2xl lg:px-8">
      <PageHeader
        title="Send feedback"
        subtitle="Bugs, ideas or complaints — all welcome."
        backLabel="Help"
        onBack={() => navigate('/help')}
      />

      <Card className="grid gap-4">
        <div>
          <p className="lab">Type</p>
          <div className="mt-2">
            <SegmentedControl
              label="Feedback type"
              value={type}
              onChange={setType}
              options={[
                { value: 'Bug', label: 'Bug' },
                { value: 'Suggestion', label: 'Idea' },
                { value: 'Complaint', label: 'Complaint' },
                { value: 'Other', label: 'Other' },
              ]}
            />
          </div>
        </div>

        <Textarea
          label="Message"
          placeholder="What happened? What did you expect?"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          hint="At least 10 characters."
        />

        <Input
          label="Email (optional)"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          hint="Only if you want a reply."
        />
      </Card>

      <Button block loading={busy} onClick={() => void send()}>
        {busy ? 'Sending…' : 'Send feedback'}
      </Button>
      <p className="text-center text-[11px] text-ink-600">
        We never share your message publicly.
      </p>
    </main>
  )
}
