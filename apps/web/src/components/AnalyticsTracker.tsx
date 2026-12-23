import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuthStore } from '../state/authStore'
import { useSettingsStore } from '../state/settingsStore'

export default function AnalyticsTracker() {
  const { pathname } = useLocation()
  const status = useAuthStore((state) => state.status)
  const isDemo = useAuthStore((state) => state.isDemo)
  const analyticsEnabled = useSettingsStore((state) => state.analytics)
  const realUser = status === 'authenticated' && !isDemo

  useEffect(() => {
    if (!realUser || !analyticsEnabled) return
    void api.analytics
      .record([{ name: 'page_view', properties: { path: pathname } }])
      .catch(() => undefined)
  }, [pathname, realUser, analyticsEnabled])

  return null
}
