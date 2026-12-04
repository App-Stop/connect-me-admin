import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { api, asApiError } from '../../api/client'
import { recovery } from '../../auth/AuthContext'
import { Button, Notice } from '../../components/ui/basic'
import { errorMessage } from '../../components/ui/feedback'
import { Field } from '../../components/ui/form'
import PasswordInput from '../../components/ui/PasswordInput'
import AuthLayout from './AuthLayout'

export default function ResetPassword() {
  const navigate = useNavigate()
  const [pw, setPw] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ReturnType<typeof asApiError> | null>(null)

  if (!recovery.resetToken) return <Navigate to="/forgot-password" replace />

  const tooShort = pw.length > 0 && pw.length < 8
  const mismatch = confirm.length > 0 && confirm !== pw

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await api.post('/admin/reset-password', { resetToken: recovery.resetToken, newPassword: pw, confirmPassword: confirm }, false)
      recovery.resetToken = null
      recovery.email = ''
      navigate('/login', { replace: true, state: { notice: 'Your password was reset. Sign in with the new password.' } })
    } catch (err) {
      setError(asApiError(err))
      setBusy(false)
    }
  }

  // A reset token that is too old, or not a reset token: the admin must start again.
  const expired = error?.status === 400 && /token/i.test(error.message)

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a password with at least 8 characters. All your sessions will end."
      footer={<Link to="/login" className="font-semibold text-[#ff8a8a] hover:underline">Back to sign in</Link>}
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="New password" htmlFor="new" error={tooShort ? 'Use at least 8 characters.' : error?.fieldError('newPassword')}>
          <PasswordInput id="new" autoComplete="new-password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} invalid={tooShort || !!error?.fieldError('newPassword')} />
        </Field>
        <Field label="Confirm new password" htmlFor="confirm" error={mismatch ? 'Passwords do not match' : error?.fieldError('confirmPassword')}>
          <PasswordInput id="confirm" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} invalid={mismatch || !!error?.fieldError('confirmPassword')} />
        </Field>
        {error && error.status !== 422 && (
          <Notice tone="bad">
            {errorMessage(error)}
            {expired && (
              <>
                {' '}
                <Link to="/forgot-password" className="font-semibold underline">Start again</Link>
              </>
            )}
          </Notice>
        )}
        <Button type="submit" loading={busy} disabled={pw.length < 8 || confirm !== pw} className="w-full !h-12 !text-base">
          Reset password
        </Button>
      </form>
    </AuthLayout>
  )
}
