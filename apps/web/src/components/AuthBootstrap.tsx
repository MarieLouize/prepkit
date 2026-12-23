import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { currentSession } from '../lib/auth'
import { syncAuthFromSession } from '../lib/authSession'
import { useAuthStore } from '../state/authStore'

export default function AuthBootstrap() {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!supabase) return

    let active = true

    function hydrate(session: Parameters<typeof syncAuthFromSession>[0]) {
      window.setTimeout(() => {
        if (!active) return
        void syncAuthFromSession(session).then(() => {
          if (active && session) void queryClient.invalidateQueries()
        })
      }, 0)
    }

    async function checkInitial() {
      try {
        const session = await currentSession()
        if (!active) return
        if (session) {
          hydrate(session)
        } else {
          const store = useAuthStore.getState()
          if (!store.isDemo && store.status === 'authenticated') store.logout()
        }
      } catch {
        // Supabase not reachable yet; keep local state.
      }
    }

    void checkInitial()

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        if (event === 'SIGNED_OUT') {
          const store = useAuthStore.getState()
          if (!store.isDemo) {
            queryClient.clear()
            store.logout()
          }
        }
        return
      }
      if (event === 'INITIAL_SESSION' && !session) return
      if (
        event === 'SIGNED_IN' ||
        event === 'TOKEN_REFRESHED' ||
        event === 'USER_UPDATED' ||
        event === 'INITIAL_SESSION'
      ) {
        hydrate(session)
      }
    })

    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [queryClient])

  return null
}
