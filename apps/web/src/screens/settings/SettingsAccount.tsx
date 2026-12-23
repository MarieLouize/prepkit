import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card } from '../../components/ui'
import { Chip, Input, PageHeader, SelectMenu, toast } from '../../components/primitives'
import { useAuthStore } from '../../state/authStore'
import { api } from '../../lib/api'
import { nigerianStates } from '../../data/academics'

export default function SettingsAccount() {
  const navigate = useNavigate()
  const profile = useAuthStore((state) => state.profile)
  const updateProfile = useAuthStore((state) => state.updateProfile)
  const userEmail = useAuthStore((state) => state.userEmail)
  const identifier = useAuthStore((state) => state.identifier)

  const [name, setName] = useState(profile.name)
  const [year, setYear] = useState(profile.examYear)
  const [state, setState] = useState(profile.state)
  const [course, setCourse] = useState(profile.targetCourse)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  async function save() {
    if (!name.trim()) {
      setFormError('Name cannot be empty')
      toast.error('Name cannot be empty')
      return
    }
    if (saving) return
    setSaving(true)
    setFormError('')
    updateProfile({ name: name.trim(), examYear: year, state, targetCourse: course.trim() })
    try {
      await api.me.update({
        name: name.trim(),
        examYear: Number(year),
        state,
        targetCourse: course.trim(),
      })
      toast.success('Account updated')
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
        title="Account"
        subtitle="Your identity on PrepKit."
        backLabel="Settings"
        onBack={() => navigate('/settings')}
      />

      <Card className="grid gap-3 lg:grid-cols-2">
        <Input label="Full name" value={name} onChange={(event) => setName(event.target.value)} />

        <div>
          <p className="lab">Exam year</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {['2026', '2027', '2028'].map((option) => (
              <Chip key={option} pressed={year === option} onClick={() => setYear(option)}>
                {option}
              </Chip>
            ))}
          </div>
        </div>

        <SelectMenu
          label="State"
          value={state}
          onChange={setState}
          placeholder="Select your state"
          options={nigerianStates.map((item) => ({ value: item, label: item }))}
        />

        <Input
          label="Target course"
          value={course}
          onChange={(event) => setCourse(event.target.value)}
          placeholder="e.g. Medicine and Surgery"
        />

        <Input
          label="Email or phone"
          value={userEmail || identifier || 'demo@prepkit.app'}
          readOnly
          hint="Contact support to change this."
        />
      </Card>

      {formError && (
        <p className="rounded-jf-sm border-2 border-coral-700 bg-coral-100 p-3 text-[13px] font-bold text-coral-700" role="alert">
          {formError}
        </p>
      )}
      <Button block loading={saving} onClick={() => void save()}>
        {saving ? 'Saving…' : 'Save changes'}
      </Button>
    </main>
  )
}
