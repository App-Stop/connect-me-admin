import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { asApiError } from '../../api/client'
import { useAuth } from '../../auth/AuthContext'
import { Button, Notice } from '../../components/ui/basic'
import { errorMessage } from '../../components/ui/feedback'
import { Field, Input } from '../../components/ui/form'
import PasswordInput from '../../components/ui/PasswordInput'
import AuthLayout from './AuthLayout'

export default function Login() {
  const { status, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as { from?: string; notice?: string } | null

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ReturnType<typeof asApiError> | null>(null)

  if (status === 'authed') return <Navigate to={state?.from && state.from !== '/login' ? state.from : '/'} replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await login(email, password)
      navigate(state?.from && state.from !== '/login' ? state.from : '/', { replace: true })
    } catch (err) {
      setError(asApiError(err))
      setBusy(false)
    }
  }

  // 401 gives one message for a wrong email and a wrong password. Do not say which one is wrong.
  const generic = error && error.status !== 422 ? errorMessage(error) : null

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to manage users, reports and notifications." >
      <form onSubmit={submit} className="space-y-5" noValidate>
        {state?.notice && <Notice tone="info">{state.notice}</Notice>}
        {status === 'offline' && <Notice tone="warn">The server could not be reached. Check your connection.</Notice>}
        <Field label="Email" htmlFor="email" error={error?.fieldError('email')}>
          <Input id="email" type="email" autoComplete="username" autoFocus required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" invalid={!!error?.fieldError('email')} />
        </Field>
        <Field
          label="Password"
          htmlFor="password"
          error={error?.fieldError('password')}
          right={
            <Link to="/forgot-password" className="text-xs font-semibold text-[#ff8a8a] hover:underline">
              Forgot password?
            </Link>
          }
        >
          <PasswordInput id="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" invalid={!!error?.fieldError('password')} />
        </Field>
        {generic && <Notice tone="bad">{generic}</Notice>}
        <Button type="submit" loading={busy} disabled={!email || !password} className="w-full !h-12 !text-base">
          Sign in
        </Button>
      </form>
    </AuthLayout>
  )
}
