import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card } from '../../components/ui'
import { PageHeader, Switch, TimeSelect, toast } from '../../components/primitives'
import { useSettingsStore } from '../../state/settingsStore'
import { useAuthStore } from '../../state/authStore'
import { api } from '../../lib/api'

export default function SettingsNotifications() {
  const navigate = useNavigate()
  const studyReminders = useSettingsStore((state) => state.studyReminders)
  const competitionUpdates = useSettingsStore((state) => state.competitionUpdates)
  const socialUpdates = useSettingsStore((state) => state.socialUpdates)
  const quietHours = useSettingsStore((state) => state.quietHours)
  const update = useSettingsStore((state) => state.update)
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const queryClient = useQueryClient()
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const meQuery = useQuery({ queryKey: ['me'], queryFn: api.me.get, enabled: realUser })

  useEffect(() => {
    const prefs = meQuery.data?.preferences
    if (!prefs || typeof prefs !== 'object') return
    const patch: Record<string, unknown> = {}
    if (typeof prefs.studyReminders === 'boolean') patch.studyReminders = prefs.studyReminders
    if (typeof prefs.competitionUpdates === 'boolean') patch.competitionUpdates = prefs.competitionUpdates
    if (typeof prefs.socialUpdates === 'boolean') patch.socialUpdates = prefs.socialUpdates
    if (typeof prefs.quietHours === 'string') patch.quietHours = prefs.quietHours
    if (Object.keys(patch).length > 0) update(patch as Parameters<typeof update>[0])
  }, [meQuery.data?.preferences, update])

  async function save() {
    if (!realUser) {
      toast.success('Notification settings saved')
      return
    }
    if (saving) return
    setSaving(true)
    setFormError('')
    try {
      await api.me.update({
        preferences: { studyReminders, competitionUpdates, socialUpdates, quietHours },
      })
      void queryClient.invalidateQueries({ queryKey: ['me'] })
      toast.success('Notification settings saved')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not save preferences'
      setFormError(message)
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-3xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <PageHeader
        title="Notifications"
        subtitle="Choose what reaches you, and when."
        backLabel="Settings"
        onBack={() => navigate('/settings')}
      />

      <Card className="grid gap-4">
        <Switch
          checked={studyReminders}
          onCheckedChange={(value) => update({ studyReminders: value })}
          label="Study reminders"
          description="A gentle nudge at your reminder time."
        />
        <Switch
          checked={competitionUpdates}
          onCheckedChange={(value) => update({ competitionUpdates: value })}
          label="Competition updates"
          description="Leaderboard changes and squad challenges."
        />
        <Switch
          checked={socialUpdates}
          onCheckedChange={(value) => update({ socialUpdates: value })}
          label="Social updates"
          description="Squad invites, cheers and messages."
        />
        <TimeSelect
          label="Quiet hours start"
          value={quietHours}
          onChange={(value) => update({ quietHours: value })}
          hint="We hold non-urgent notifications after this time."
        />
      </Card>

      {formError && (
        <p className="rounded-jf-sm border-2 border-coral-700 bg-coral-100 p-3 text-[13px] font-bold text-coral-700" role="alert">
          {formError}
        </p>
      )}
      <Button block loading={saving} onClick={() => void save()}>
        {saving ? 'Saving…' : 'Save preferences'}
      </Button>
    </main>
  )
}
