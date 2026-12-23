import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card } from '../../components/ui'
import { PageHeader, SegmentedControl, Switch, toast } from '../../components/primitives'
import { useSettingsStore } from '../../state/settingsStore'
import { useAuthStore } from '../../state/authStore'
import { api } from '../../lib/api'

export default function SettingsAppearance() {
  const navigate = useNavigate()
  const dataSaver = useSettingsStore((state) => state.dataSaver)
  const reducedMotion = useSettingsStore((state) => state.reducedMotion)
  const fontScale = useSettingsStore((state) => state.fontScale)
  const theme = useSettingsStore((state) => state.theme)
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
    if (typeof prefs.dataSaver === 'boolean') patch.dataSaver = prefs.dataSaver
    if (typeof prefs.reducedMotion === 'boolean') patch.reducedMotion = prefs.reducedMotion
    if (prefs.fontScale === 'Small' || prefs.fontScale === 'Default' || prefs.fontScale === 'Large') {
      patch.fontScale = prefs.fontScale
    }
    if (prefs.theme === 'light' || prefs.theme === 'dark') {
      patch.theme = prefs.theme
    }
    if (Object.keys(patch).length > 0) update(patch as Parameters<typeof update>[0])
  }, [meQuery.data?.preferences, update])

  async function save() {
    if (!realUser) {
      toast.success('Appearance settings saved')
      return
    }
    if (saving) return
    setSaving(true)
    setFormError('')
    try {
      await api.me.update({ preferences: { dataSaver, reducedMotion, fontScale, theme } })
      void queryClient.invalidateQueries({ queryKey: ['me'] })
      toast.success('Appearance settings saved')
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
        title="Appearance & data"
        subtitle="Built for cheap phones and slow networks."
        backLabel="Settings"
        onBack={() => navigate('/settings')}
      />

      <Card className="grid gap-4">
        <div>
          <p className="lab">Theme</p>
          <div className="mt-2">
            <SegmentedControl
              label="Theme"
              value={theme}
              onChange={(value) => update({ theme: value })}
              options={[
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
              ]}
            />
          </div>
        </div>
        <Switch
          checked={dataSaver}
          onCheckedChange={(value) => update({ dataSaver: value })}
          label="Data saver"
          description="Load lighter images and skip decoration animations."
        />
        <Switch
          checked={reducedMotion}
          onCheckedChange={(value) => update({ reducedMotion: value })}
          label="Reduce motion"
          description="Fewer animations and transitions."
        />
        <div>
          <p className="lab">Text size</p>
          <div className="mt-2">
            <SegmentedControl
              label="Text size"
              value={fontScale}
              onChange={(value) => update({ fontScale: value })}
              options={[
                { value: 'Small', label: 'Small' },
                { value: 'Default', label: 'Default' },
                { value: 'Large', label: 'Large' },
              ]}
            />
          </div>
        </div>
      </Card>

      <Card>
        <p className="lab">Offline packs</p>
        <p className="mt-1 text-sm text-ink-600">
          PrepKit works without data once a pack is downloaded.
        </p>
        <div className="mt-3">
          <Button block variant="neutral" onClick={() => navigate('/settings/offline')}>
            Manage offline packs
          </Button>
        </div>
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
