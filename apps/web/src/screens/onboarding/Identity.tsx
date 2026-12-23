import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { OnboardingStep } from './OnboardingStep'
import { Card } from '../../components/ui'
import { Input, SelectMenu } from '../../components/primitives'
import { useAuthStore } from '../../state/authStore'
import { ROUTES } from '../../routes'

const states = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT', 'Gombe', 'Imo',
  'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa',
  'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe',
  'Zamfara',
]

export default function Identity() {
  const navigate = useNavigate()
  const profile = useAuthStore((state) => state.profile)
  const updateProfile = useAuthStore((state) => state.updateProfile)
  const [name, setName] = useState(profile.name)
  const [year, setYear] = useState(profile.examYear)
  const [state, setState] = useState(profile.state)

  const canContinue = name.trim().length > 1 && state.length > 0

  function next() {
    updateProfile({ name: name.trim(), examYear: year, state })
    navigate(ROUTES.onboardingSubjects)
  }

  return (
    <OnboardingStep
      step={1}
      title="Who are we preparing?"
      subtitle="This personalises your plan and your score targets."
      onBack={() => navigate(ROUTES.welcome)}
      onNext={next}
      nextDisabled={!canContinue}
    >
      <Card className="grid gap-4">
        <Input
          label="Your name"
          placeholder="e.g. Tobi"
          value={name}
          onChange={(event) => setName(event.target.value)}
          hint="This is how you’ll appear on leaderboards."
        />

        <div>
          <p className="lab">Exam year</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {['2026', '2027', '2028'].map((option) => {
              const active = year === option
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setYear(option)}
                  className="rounded-jf-md border-2 border-line p-3 text-center"
                  style={{
                    background: active ? 'var(--pk-mint-300)' : 'var(--pk-paper-50)',
                    boxShadow: active ? 'none' : '0 3px 0 var(--pk-line)',
                    transform: active ? 'translateY(2px)' : undefined,
                  }}
                >
                  <span className="block text-[18px] font-extrabold leading-none">{option}</span>
                  <span className="mt-1 block text-[10px] font-bold text-ink-600">JAMB year</span>
                </button>
              )
            })}
          </div>
        </div>

        <SelectMenu
          label="State"
          value={state}
          onChange={setState}
          placeholder="Select your state"
          options={states.map((item) => ({ value: item, label: item }))}
        />
      </Card>
    </OnboardingStep>
  )
}
