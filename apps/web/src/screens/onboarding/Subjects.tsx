import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { OnboardingStep } from './OnboardingStep'
import { Card } from '../../components/ui'
import { Badge, Input } from '../../components/primitives'
import { Check } from '../../components/icons'
import { subjectMeta } from '../../data/subjects'
import { useAuthStore } from '../../state/authStore'
import { ROUTES } from '../../routes'

const choices = [
  { code: 'BIO', label: 'Biology' },
  { code: 'CHE', label: 'Chemistry' },
  { code: 'PHY', label: 'Physics' },
  { code: 'MAT', label: 'Mathematics' },
  { code: 'ECO', label: 'Economics' },
  { code: 'GOV', label: 'Government' },
  { code: 'LIT', label: 'Literature' },
  { code: 'AGR', label: 'Agricultural Science' },
]

export default function Subjects() {
  const navigate = useNavigate()
  const profile = useAuthStore((state) => state.profile)
  const updateProfile = useAuthStore((state) => state.updateProfile)
  const [subjects, setSubjects] = useState<string[]>(
    profile.subjects.includes('ENG') ? profile.subjects : ['ENG', ...profile.subjects],
  )
  const [course, setCourse] = useState(profile.targetCourse)

  const electives = subjects.filter((code) => code !== 'ENG')
  const canContinue = electives.length === 3 && course.trim().length > 1

  function toggle(code: string) {
    if (code === 'ENG') return
    setSubjects((prev) => {
      if (prev.includes(code)) return prev.filter((item) => item !== code)
      if (prev.filter((item) => item !== 'ENG').length >= 3) return prev
      return [...prev, code]
    })
  }

  function next() {
    updateProfile({ subjects, targetCourse: course.trim() })
    navigate(ROUTES.onboardingTarget)
  }

  return (
    <OnboardingStep
      step={2}
      title="Pick your subjects"
      subtitle="English is compulsory. Choose three more for your JAMB combination."
      onBack={() => navigate(ROUTES.onboardingIdentity)}
      onNext={next}
      nextDisabled={!canContinue}
    >
      <Card className="grid gap-4">
        <div>
          <div className="flex items-center justify-between">
            <span className="lab">Subjects</span>
            <span
              className="pk-badge"
              style={{
                background:
                  electives.length === 3 ? 'var(--pk-lime-300)' : 'var(--pk-cream-200)',
              }}
            >
              {electives.length} of 3 electives
            </span>
          </div>
          <div className="mt-2 flex gap-1.5" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="h-2 flex-1 rounded-full"
                style={{
                  background: i < electives.length ? 'var(--pk-mint-300)' : 'var(--pk-cream-200)',
                }}
              />
            ))}
          </div>

          <div
            className="mt-3 flex items-center gap-2 rounded-jf-md border-2 border-line bg-paper-50 p-2.5"
            style={{ boxShadow: '0 2px 0 var(--pk-line)' }}
          >
            <span
              className="grid h-9 w-9 flex-none place-items-center rounded-full border-2 border-line text-[17px]"
              style={{ background: 'var(--pk-sub-english)' }}
              aria-hidden="true"
            >
              📖
            </span>
            <span className="flex-1 text-[14px] font-extrabold">English</span>
            <Badge tone="leaf">Required</Badge>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2">
            {choices.map((choice) => {
              const meta = subjectMeta(choice.code)
              const selected = subjects.includes(choice.code)
              const full = electives.length >= 3 && !selected
              return (
                <button
                  key={choice.code}
                  type="button"
                  aria-pressed={selected}
                  disabled={full}
                  onClick={() => toggle(choice.code)}
                  className="flex items-center gap-2 rounded-jf-md border-2 border-line p-3 text-left"
                  style={{
                    background: selected
                      ? (meta?.colorVar ?? 'var(--pk-mint-300)')
                      : 'var(--pk-paper-50)',
                    boxShadow: selected ? 'none' : '0 3px 0 var(--pk-line)',
                    transform: selected ? 'translateY(2px)' : undefined,
                    opacity: full ? 0.45 : 1,
                  }}
                >
                  <span className="text-[18px]" aria-hidden="true">
                    {meta?.emoji ?? '📘'}
                  </span>
                  <span className="min-w-0 flex-1 text-[13px] font-extrabold leading-tight">
                    {choice.label}
                  </span>
                  {selected && (
                    <span
                      className="grid h-5 w-5 flex-none place-items-center rounded-full border-2 border-line bg-paper-50"
                      aria-hidden="true"
                    >
                      <Check size={11} strokeWidth={3} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        <Input
          label="Target course"
          placeholder="e.g. Medicine and Surgery"
          value={course}
          onChange={(event) => setCourse(event.target.value)}
          hint="We use this to suggest the right subject combination."
        />
      </Card>
    </OnboardingStep>
  )
}
