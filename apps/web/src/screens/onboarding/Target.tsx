import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { OnboardingStep } from './OnboardingStep'
import { Card } from '../../components/ui'
import { Input, TimeSelect } from '../../components/primitives'
import { useAuthStore } from '../../state/authStore'
import { ROUTES } from '../../routes'

const goals = ['10 questions', '20 questions', '30 questions']

export default function Target() {
  const navigate = useNavigate()
  const profile = useAuthStore((state) => state.profile)
  const updateProfile = useAuthStore((state) => state.updateProfile)
  const [score, setScore] = useState(profile.targetScore)
  const [goal, setGoal] = useState(profile.dailyGoal)
  const [time, setTime] = useState(profile.reminderTime)

  const numericScore = Number(score)
  const canContinue = Number.isFinite(numericScore) && numericScore >= 100 && numericScore <= 400

  function next() {
    updateProfile({ targetScore: score, dailyGoal: goal, reminderTime: time })
    navigate(ROUTES.onboardingReady)
  }

  return (
    <OnboardingStep
      step={3}
      title="Set your target"
      subtitle="A clear target makes the daily work easier to keep."
      onBack={() => navigate(ROUTES.onboardingSubjects)}
      onNext={next}
      nextDisabled={!canContinue}
    >
      <Card className="grid gap-4">
        <Input
          label="Target JAMB score (out of 400)"
          type="number"
          min={100}
          max={400}
          value={score}
          onChange={(event) => setScore(event.target.value)}
          hint="Between 100 and 400."
        />

        <div>
          <p className="lab">Daily goal</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {goals.map((option) => {
              const active = goal === option
              const num = option.split(' ')[0] ?? option
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setGoal(option)}
                  className="rounded-jf-md border-2 border-line p-3 text-center"
                  style={{
                    background: active ? 'var(--pk-butter-300)' : 'var(--pk-paper-50)',
                    boxShadow: active ? 'none' : '0 3px 0 var(--pk-line)',
                    transform: active ? 'translateY(2px)' : undefined,
                  }}
                >
                  <span className="block text-[20px] font-extrabold leading-none">{num}</span>
                  <span className="mt-1 block text-[10px] font-bold text-ink-600">
                    questions/day
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <TimeSelect
          label="Study reminder"
          value={time}
          onChange={setTime}
          hint="We send one gentle nudge at this time."
        />
      </Card>
    </OnboardingStep>
  )
}
