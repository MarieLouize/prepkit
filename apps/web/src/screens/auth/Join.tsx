import { useNavigate, useSearchParams } from 'react-router-dom'
import { AuthShell } from './AuthShell'
import { Button, Card } from '../../components/ui'
import { Badge } from '../../components/primitives'
import { ROUTES } from '../../routes'

const perks = [
  { emoji: '🎯', text: 'Full Repeated Topics access', tone: 'var(--pk-lime-300)' },
  { emoji: '🔥', text: 'Daily question + streak', tone: 'var(--pk-butter-300)' },
  { emoji: '🧪', text: '2 free mocks a month', tone: 'var(--pk-sky-300)' },
]

export default function Join() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const ref = (params.get('ref') ?? 'A FRIEND').toUpperCase()

  return (
    <AuthShell
      emoji="🎉"
      tone="var(--pk-peach-300)"
      title="You are invited"
      subtitle={`${ref} thinks PrepKit can help you score higher.`}
      onBack={() => navigate(ROUTES.welcome)}
    >
      <Card>
        <div className="flex items-center justify-between">
          <span className="lab">Invite code</span>
          <Badge tone="leaf">{ref}</Badge>
        </div>
        <p className="mt-2.5 text-[15px] font-extrabold">You get right away</p>
        <div className="mt-2 grid gap-2">
          {perks.map((perk) => (
            <div
              key={perk.text}
              className="flex items-center gap-2.5 rounded-jf-md bg-paper-50 p-2.5"
              style={{ boxShadow: 'var(--pk-soft)' }}
            >
              <span
                className="grid h-8 w-8 flex-none place-items-center rounded-full border-2 border-line text-[15px]"
                style={{ background: perk.tone }}
                aria-hidden="true"
              >
                {perk.emoji}
              </span>
              <span className="text-[13px] font-bold">{perk.text}</span>
            </div>
          ))}
        </div>
      </Card>

      <Button block onClick={() => navigate(ROUTES.signup)}>
        Create an account
      </Button>
      <Button block variant="neutral" onClick={() => navigate(ROUTES.login)}>
        I already have an account
      </Button>
    </AuthShell>
  )
}
