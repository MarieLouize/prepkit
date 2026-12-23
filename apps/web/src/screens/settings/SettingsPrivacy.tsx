import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card } from '../../components/ui'
import {
  PageHeader,
  SegmentedControl,
  Switch,
  toast,
} from '../../components/primitives'
import { useSettingsStore } from '../../state/settingsStore'
import { useAuthStore } from '../../state/authStore'
import { api } from '../../lib/api'

export default function SettingsPrivacy() {
  const navigate = useNavigate()
  const profileVisibility = useSettingsStore((state) => state.profileVisibility)
  const showOnLeaderboard = useSettingsStore((state) => state.showOnLeaderboard)
  const challengeInvites = useSettingsStore((state) => state.challengeInvites)
  const analytics = useSettingsStore((state) => state.analytics)
  const update = useSettingsStore((state) => state.update)
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const realUser = status === 'authenticated' && !isDemo
  const queryClient = useQueryClient()
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [exporting, setExporting] = useState(false)
  const meQuery = useQuery({ queryKey: ['me'], queryFn: api.me.get, enabled: realUser })

  useEffect(() => {
    const prefs = meQuery.data?.preferences
    if (!prefs || typeof prefs !== 'object') return
    const patch: Record<string, unknown> = {}
    if (
      prefs.profileVisibility === 'Public' ||
      prefs.profileVisibility === 'Friends' ||
      prefs.profileVisibility === 'Private'
    ) {
      patch.profileVisibility = prefs.profileVisibility
    }
    if (typeof prefs.showOnLeaderboard === 'boolean') patch.showOnLeaderboard = prefs.showOnLeaderboard
    if (typeof prefs.challengeInvites === 'boolean') patch.challengeInvites = prefs.challengeInvites
    if (typeof prefs.analytics === 'boolean') patch.analytics = prefs.analytics
    if (Object.keys(patch).length > 0) update(patch as Parameters<typeof update>[0])
  }, [meQuery.data?.preferences, update])

  async function save() {
    if (!realUser) {
      toast.success('Privacy settings saved')
      return
    }
    if (saving) return
    setSaving(true)
    setFormError('')
    try {
      await api.me.update({
        preferences: { profileVisibility, showOnLeaderboard, challengeInvites, analytics },
      })
      void queryClient.invalidateQueries({ queryKey: ['me'] })
      toast.success('Privacy settings saved')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not save preferences'
      setFormError(message)
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  async function exportData() {
    if (!realUser) {
      toast.success('Export requested (demo)')
      return
    }
    if (exporting) return
    setExporting(true)
    try {
      const data = await api.me.export()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'prepkit-export.json'
      anchor.click()
      URL.revokeObjectURL(url)
      toast.success('Your data export has been downloaded')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not export your data')
    } finally {
      setExporting(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-4xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <PageHeader
        title="Privacy & data"
        subtitle="You control what others see."
        backLabel="Settings"
        onBack={() => navigate('/settings')}
      />

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <Card className="grid gap-4">
        <div>
          <p className="lab">Profile visibility</p>
          <div className="mt-2">
            <SegmentedControl
              label="Profile visibility"
              value={profileVisibility}
              onChange={(value) => update({ profileVisibility: value })}
              options={[
                { value: 'Public', label: 'Public' },
                { value: 'Friends', label: 'Friends' },
                { value: 'Private', label: 'Private' },
              ]}
            />
          </div>
        </div>

        <Switch
          checked={showOnLeaderboard}
          onCheckedChange={(value) => update({ showOnLeaderboard: value })}
          label="Show me on leaderboards"
          description="Turn off to compete without your name appearing."
        />
        <Switch
          checked={challengeInvites}
          onCheckedChange={(value) => update({ challengeInvites: value })}
          label="Allow challenge invites"
          description="Let friends challenge you to mocks."
        />
        <Switch
          checked={analytics}
          onCheckedChange={(value) => update({ analytics: value })}
          label="Product analytics"
          description="Help us improve PrepKit with anonymous usage data."
        />
      </Card>

      <Card>
        <p className="lab">Your data</p>
        <p className="mt-1 text-sm text-ink-600">
          Download a copy of your progress, or delete your account from the danger zone.
        </p>
        <div className="mt-3 grid gap-2">
          <Button block variant="neutral" loading={exporting} onClick={() => void exportData()}>
            {exporting ? 'Preparing export…' : 'Request data export'}
          </Button>
          <Button block variant="secondary" onClick={() => navigate('/settings/danger')}>
            Go to danger zone
          </Button>
        </div>
      </Card>
      </div>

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
