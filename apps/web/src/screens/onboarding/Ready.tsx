import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { OnboardingStep } from './OnboardingStep'
import { Card, Sticker } from '../../components/ui'
import { Badge } from '../../components/primitives'
import { toast } from '../../components/Toaster'
import { subjectMeta } from '../../data/subjects'
import { useAuthStore } from '../../state/authStore'
import { useAppStore } from '../../state/appStore'
import { api } from '../../lib/api'
import { ROUTES } from '../../routes'

export default function Ready() {
  const navigate = useNavigate()
  const profile = useAuthStore((state) => state.profile)
  const completeSetup = useAuthStore((state) => state.completeSetup)
  const addXp = useAppStore((state) => state.addXp)
  const addCoins = useAppStore((state) => state.addCoins)
  const [loading, setLoading] = useState(false)
  const finishing = useRef(false)

  function finish() {
    if (finishing.current) return
    finishing.current = true
    setLoading(true)
    window.setTimeout(async () => {
      let syncFailed = false
      try {
        await api.me.update({
          name: profile.name,
          examYear: Number(profile.examYear),
          state: profile.state,
          subjects: profile.subjects,
          targetCourse: profile.targetCourse,
          targetScore: Number(profile.targetScore),
          dailyGoal: profile.dailyGoal,
          dailyGoalQuestions: Number(profile.dailyGoal.split(' ')[0]) || 20,
          setupComplete: true,
        })
      } catch {
        syncFailed = true
      }
      completeSetup()
      addXp(50)
      addCoins(20)
      if (syncFailed) {
        toast.error('Could not sync your plan to the server. It is saved on this device.')
      } else {
        toast.success('Your plan is ready · +50 XP · +20 gems')
      }
      navigate(ROUTES.home, { replace: true })
    }, 500)
  }

  const subjectCodes = profile.subjects.length ? profile.subjects : ['ENG', 'BIO']

  return (
    <OnboardingStep
      step={4}
      title="You are all set"
      subtitle="Here is the plan we will start with."
      onBack={() => navigate(ROUTES.onboardingTarget)}
      onNext={finish}
      nextLabel={loading ? 'Setting up…' : 'Enter PrepKit'}
      nextDisabled={loading}
      nextLoading={loading}
    >
      <Card className="relative" style={{ background: 'var(--pk-lime-300)' }}>
        <div className="flex items-center justify-between">
          <span className="lab" style={{ color: 'var(--pk-ink-900)' }}>
            Your plan
          </span>
          <Badge tone="leaf">JAMB {profile.examYear}</Badge>
        </div>
        <p className="mt-2 text-[20px] font-extrabold">{profile.name || 'Scholar'}</p>
        <p className="text-[13px] font-bold text-ink-900/70">
          {profile.state || 'Nigeria'} · {profile.targetCourse || 'Course not set'}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {subjectCodes.map((code) => {
            const meta = subjectMeta(code)
            return (
              <span
                key={code}
                className="inline-flex items-center gap-1 rounded-full border-2 border-line bg-paper-50 px-2.5 py-1 text-[12px] font-extrabold"
              >
                <span aria-hidden="true">{meta?.emoji ?? '📘'}</span>
                {meta?.name ?? code}
              </span>
            )
          })}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            { label: 'Target', value: `${profile.targetScore}/400` },
            { label: 'Daily goal', value: `${(profile.dailyGoal.split(' ')[0] ?? '20')} Qs` },
            { label: 'Reminder', value: profile.reminderTime },
          ].map((item) => (
            <div key={item.label} className="rounded-jf-md bg-paper-50 p-2.5 text-center">
              <p className="text-[10px] font-bold text-ink-600">{item.label}</p>
              <p className="mt-0.5 text-[14px] font-extrabold">{item.value}</p>
            </div>
          ))}
        </div>

        <Sticker tone="butter" width={82} rotate={8} className="absolute -right-2 -top-3">
          Ready!
        </Sticker>
      </Card>

      <Card>
        <div className="flex items-start gap-3">
          <span
            className="grid h-10 w-10 flex-none place-items-center rounded-jf-md border-2 border-line text-[18px]"
            style={{ background: 'var(--pk-sky-300)' }}
            aria-hidden="true"
          >
            🔬
          </span>
          <div>
            <p className="lab">Recommended start</p>
            <p className="mt-1 text-[13px] font-bold text-ink-600">
              Begin with the Biology diagnostic. It takes about 8 minutes and shows exactly where
              your marks are leaking.
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Badge tone="sky">Repeated Topics</Badge>
          <Badge tone="blossom">Daily streak</Badge>
          <Badge>2 free mocks</Badge>
        </div>
      </Card>
    </OnboardingStep>
  )
}
