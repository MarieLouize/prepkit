import type { Session } from '@supabase/supabase-js'
import { api } from './api'
import { useAuthStore } from '../state/authStore'

export async function syncAuthFromSession(session: Session | null): Promise<void> {
  const store = useAuthStore.getState()
  if (!session) {
    if (!store.isDemo && store.status !== 'guest' && store.status !== 'pending') store.logout()
    return
  }
  try {
    const profile = await api.me.get()
    store.setRemoteProfile(profile)
  } catch {
    store.setSessionFallback(session.user.email ?? null, session.user.user_metadata)
  }
}
