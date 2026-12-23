import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card } from '../../components/ui'
import { Badge, Chip, Input, PageHeader, TimeSelect, toast } from '../../components/primitives'
import { dailyGoals, subjectChoices } from '../../data/academics'
import { useAuthStore } from '../../state/authStore'
import { api } from '../../lib/api'

export default function SettingsStudy() {
  const navigate = useNavigate()
  const profile = useAuthStore((state) => state.profile)
  const updateProfile = useAuthStore((state) => state.updateProfile)

  const [subjects, setSubjects] = useState<string[]>(
    profile.subjects.includes('ENG') ? profile.subjects : ['ENG', ...profile.subjects],
  )
  const [score, setScore] = useState(profile.targetScore)
  const [goal, setGoal] = useState(profile.dailyGoal)
  const [time, setTime] = useState(profile.reminderTime)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const electives = subjects.filter((code) => code !== 'ENG')

  function toggle(code: string) {
    if (code === 'ENG') return
    setSubjects((prev) => {
      if (prev.includes(code)) return prev.filter((item) => item !== code)
      if (prev.filter((item) => item !== 'ENG').length >= 3) return prev
      return [...prev, code]
    })
  }

  async function save() {
    if (electives.length !== 3) {
      setFormError('Choose exactly three elective subjects')
      toast.error('Choose exactly three elective subjects')
      return
    }
    const numericScore = Number(score)
    if (!Number.isFinite(numericScore) || numericScore < 100 || numericScore > 400) {
      setFormError('Target score must be between 100 and 400')
      toast.error('Target score must be between 100 and 400')
      return
    }
    if (saving) return
    setSaving(true)
    setFormError('')
    updateProfile({ subjects, targetScore: score, dailyGoal: goal, reminderTime: time })
    try {
      await api.me.update({
        subjects,
        targetScore: numericScore,
        dailyGoal: goal,
        dailyGoalQuestions: Number(goal.split(' ')[0]) || 20,
      })
      toast.success('Study plan updated')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Saved on device; sync failed'
      setFormError(message)
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-4xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <PageHeader
        title="Study plan"
        subtitle="Subjects, target and daily habit."
        backLabel="Settings"
        onBack={() => navigate('/settings')}
      />

      <Card className="grid gap-3 lg:grid-cols-2">
        <div className="lg:col-span-2">
        <div className="flex items-center justify-between">
          <span className="lab">Subjects</span>
          <span className="text-xs font-bold text-ink-600">{electives.length} of 3 electives</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <span
            className="chip inline-flex cursor-default items-center gap-1"
            aria-disabled="true"
            style={{ opacity: 0.7 }}
          >
            English <Badge tone="leaf">Required</Badge>
          </span>
          {subjectChoices.map((choice) => (
            <Chip
              key={choice.code}
              pressed={subjects.includes(choice.code)}
              onClick={() => toggle(choice.code)}
            >
              {choice.label}
            </Chip>
          ))}
        </div>
        </div>

        <Input
          label="Target JAMB score (out of 400)"
          type="number"
          min={100}
          max={400}
          value={score}
          onChange={(event) => setScore(event.target.value)}
        />

        <div>
          <p className="lab">Daily goal</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {dailyGoals.map((option) => (
              <Chip key={option} pressed={goal === option} onClick={() => setGoal(option)}>
                {option}
              </Chip>
            ))}
          </div>
        </div>

        <TimeSelect label="Study reminder" value={time} onChange={setTime} />
      </Card>

      {formError && (
        <p className="rounded-jf-sm border-2 border-coral-700 bg-coral-100 p-3 text-[13px] font-bold text-coral-700" role="alert">
          {formError}
        </p>
      )}
      <Button block loading={saving} onClick={() => void save()}>
        {saving ? 'Saving…' : 'Save study plan'}
      </Button>
    </main>
  )
}
