import { useState, type FormEvent } from 'react'
import { api, asApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Button, Card, Detail, DetailGrid, LinkButton, Notice, PageHeader } from '../components/ui/basic'
import { errorMessage, useToast } from '../components/ui/feedback'
import { Field } from '../components/ui/form'
import PasswordInput from '../components/ui/PasswordInput'

export function Profile() {
  const { admin, logout } = useAuth()
  return (
    <>
      <PageHeader title="Profile" subtitle="The admin account that is signed in on this device." />
      <Card
        title="Your account"
        action={
          <LinkButton to="/profile/password" size="sm" icon="lock">
            Change password
          </LinkButton>
        }
      >
        <DetailGrid cols={2}>
          <Detail label="Name">{admin?.fullName}</Detail>
          <Detail label="Email">{admin?.email}</Detail>
        </DetailGrid>
        <div className="mt-8 border-t border-line pt-6">
          <Button variant="danger" icon="logout" onClick={() => void logout()}>
            Sign out
          </Button>
          <p className="mt-2 text-xs text-muted/70">Only this device is signed out. Other devices stay signed in.</p>
        </div>
      </Card>
    </>
  )
}

export function ChangePassword() {
  const toast = useToast()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ReturnType<typeof asApiError> | null>(null)

  const tooShort = next.length > 0 && next.length < 8
  const same = next.length > 0 && next === current
  // The API has no field to confirm the new password: this check is only in the app.
  const mismatch = again.length > 0 && again !== next

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await api.patch('/admin/change-password', { currentPassword: current, newPassword: next })
      toast.success('Password changed. You stay signed in on your devices.')
      setCurrent('')
      setNext('')
      setAgain('')
    } catch (err) {
      const apiErr = asApiError(err)
      setError(apiErr)
      if (apiErr.status !== 422) toast.error(errorMessage(apiErr))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Change password" back={{ to: '/profile', label: 'Profile' }} subtitle="Choose a new password with at least 8 characters." />
      <Card className="max-w-xl">
        <form onSubmit={submit} className="space-y-5" noValidate>
          <Field label="Current password" htmlFor="cur" error={error?.fieldError('currentPassword') ?? (error?.status === 400 && /current/i.test(error.message) ? error.message : undefined)}>
            <PasswordInput id="cur" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          </Field>
          <Field label="New password" htmlFor="new" error={tooShort ? 'Use at least 8 characters.' : same ? 'The new password must be different from the current password.' : error?.fieldError('newPassword')}>
            <PasswordInput id="new" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} invalid={tooShort || same} />
          </Field>
          <Field label="Type the new password again" htmlFor="again" error={mismatch ? 'Passwords do not match' : undefined}>
            <PasswordInput id="again" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} invalid={mismatch} />
          </Field>
          {error && error.status === 400 && !/current/i.test(error.message) && <Notice tone="bad">{error.message}</Notice>}
          <Button type="submit" loading={busy} disabled={!current || next.length < 8 || same || again !== next}>
            Change password
          </Button>
        </form>
      </Card>
    </>
  )
}
