import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthShell } from './AuthShell'
import { Button, Card } from '../../components/ui'
import { Input, PasswordInput } from '../../components/primitives'
import { toast } from '../../components/Toaster'
import { updatePassword } from '../../lib/auth'
import { ROUTES } from '../../routes'
import { useDebouncedValue } from '../../lib/useDebouncedValue'

export default function ResetPassword() {
  const navigate = useNavigate()
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [formError, setFormError] = useState('')
  const [touched, setTouched] = useState({ next: false, confirm: false })
  const [loading, setLoading] = useState(false)
  const debouncedNext = useDebouncedValue(next)
  const debouncedConfirm = useDebouncedValue(confirm)

  const validateNext = (value: string) =>
    !value ? 'Password is required' : value.length < 6 ? 'Use at least 6 characters' : ''
  const validateConfirm = (value: string, password: string) =>
    !value ? 'Confirm your password' : password !== value ? 'Passwords do not match' : ''
  const nextError = validateNext(next)
  const confirmError = validateConfirm(confirm, next)
  const showNextError =
    debouncedNext === next && (touched.next || debouncedNext.length > 0)
      ? validateNext(debouncedNext)
      : ''
  const showConfirmError =
    debouncedConfirm === confirm &&
    debouncedNext === next &&
    (touched.confirm || debouncedConfirm.length > 0)
      ? validateConfirm(debouncedConfirm, debouncedNext)
      : ''

  async function submit() {
    setTouched({ next: true, confirm: true })
    if (nextError) {
      toast.error(nextError)
      return
    }
    if (confirmError) {
      toast.error(confirmError)
      return
    }
    setFormError('')
    setLoading(true)
    try {
      await updatePassword(next)
      toast.success('Password updated')
      navigate(ROUTES.login)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not update your password'
      setFormError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      emoji="🔐"
      tone="var(--pk-lilac-300)"
      title="Set a new password"
      subtitle="Choose something you will remember."
      onBack={() => navigate(ROUTES.login)}
    >
      <Card className="grid gap-4">
        <PasswordInput
          label="New password"
          placeholder="At least 6 characters"
          value={next}
          autoComplete="new-password"
          onChange={(event) => {
            setNext(event.target.value)
            setFormError('')
          }}
          onBlur={() => setTouched((prev) => ({ ...prev, next: true }))}
          error={showNextError || undefined}
        />
        <PasswordInput
          label="Confirm password"
          placeholder="Repeat the password"
          value={confirm}
          autoComplete="new-password"
          onChange={(event) => {
            setConfirm(event.target.value)
            setFormError('')
          }}
          onBlur={() => setTouched((prev) => ({ ...prev, confirm: true }))}
          error={showConfirmError || undefined}
        />
      </Card>
      {formError && (
        <p className="rounded-jf-sm border-2 border-coral-700 bg-coral-100 p-3 text-[13px] font-bold text-coral-700" role="alert">
          {formError}
        </p>
      )}
      <Button block onClick={submit} loading={loading}>
        {loading ? 'Updating…' : 'Update password'}
      </Button>
    </AuthShell>
  )
}
