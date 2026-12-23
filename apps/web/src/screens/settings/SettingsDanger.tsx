import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card } from '../../components/ui'
import { ConfirmDialog, PageHeader, toast } from '../../components/primitives'
import { LogOut, Trash2 } from '../../components/icons'
import { signOut as signOutSupabase } from '../../lib/auth'
import { api } from '../../lib/api'
import { useAuthStore } from '../../state/authStore'

type ConfirmKind = 'delete' | 'clear' | null

export default function SettingsDanger() {
  const navigate = useNavigate()
  const logout = useAuthStore((state) => state.logout)
  const isDemo = useAuthStore((state) => state.isDemo)
  const [confirm, setConfirm] = useState<ConfirmKind>(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  async function signOut() {
    if (busy) return
    setBusy(true)
    setFormError('')
    if (!isDemo) {
      try {
        await signOutSupabase()
      } catch {
        // Clear local session even if Supabase is unreachable.
      }
    }
    logout()
    navigate('/welcome')
  }

  async function deleteAccount() {
    if (busy) return
    setBusy(true)
    setFormError('')
    if (!isDemo) {
      try {
        await api.me.remove()
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Could not delete your account'
        setBusy(false)
        setConfirm(null)
        setFormError(message)
        toast.error(message)
        return
      }
      try {
        await signOutSupabase()
      } catch {
        // The server-side user is already gone; clear local state next.
      }
    }
    try {
      localStorage.removeItem('prepkit-auth')
      localStorage.removeItem('prepkit-settings')
    } catch {}
    logout()
    setBusy(false)
    toast.success(isDemo ? 'Demo data cleared' : 'Account deleted')
    navigate('/welcome')
  }

  function clearLocal() {
    try {
      sessionStorage.clear()
      localStorage.removeItem('prepkit-active-diagnostic')
    } catch {}
    setConfirm(null)
    toast.success('Local study data cleared')
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md lg:max-w-2xl lg:px-8 flex-col gap-4 px-5 pb-10 pt-5">
      <PageHeader
        title="Sign out & data"
        subtitle="Session and account controls."
        backLabel="Settings"
        onBack={() => navigate('/settings')}
      />

      {formError && (
        <p className="rounded-jf-sm border-2 border-coral-700 bg-coral-100 p-3 text-[13px] font-bold text-coral-700" role="alert">
          {formError}
        </p>
      )}

      <Card>
        <p className="lab">Session</p>
        <p className="mt-1 text-sm text-ink-600">
          Sign out on this device. Your progress stays on your account.
        </p>
        <div className="mt-3">
          <Button block variant="neutral" loading={busy} onClick={() => void signOut()}>
            <LogOut size={18} aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </Card>

      <Card>
        <p className="lab">Local data</p>
        <p className="mt-1 text-sm text-ink-600">
          Clear in-progress diagnostics and cached session data on this device.
        </p>
        <div className="mt-3">
          <Button block variant="neutral" onClick={() => setConfirm('clear')}>
            Clear local data
          </Button>
        </div>
      </Card>

      <Card>
        <p className="lab">Danger zone</p>
        <p className="mt-1 text-sm text-ink-600">
          Deleting your account removes your progress, streaks and rewards. This cannot be undone.
        </p>
        <div className="mt-3">
          <Button block variant="secondary" disabled={busy} onClick={() => setConfirm('delete')}>
            <Trash2 size={18} aria-hidden="true" />
            Delete account
          </Button>
        </div>
      </Card>

      <ConfirmDialog
        open={confirm === 'delete'}
        onOpenChange={(open) => setConfirm(open ? 'delete' : null)}
        title="Delete your account?"
        description="Your progress, streaks and rewards will be permanently removed."
        confirmLabel={busy ? 'Deleting…' : 'Delete account'}
        confirmLoading={busy}
        destructive
        onConfirm={() => void deleteAccount()}
      />
      <ConfirmDialog
        open={confirm === 'clear'}
        onOpenChange={(open) => setConfirm(open ? 'clear' : null)}
        title="Clear local data?"
        description="In-progress diagnostics and cached session data will be removed from this device."
        confirmLabel="Clear data"
        destructive
        onConfirm={clearLocal}
      />
    </main>
  )
}
