import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, asApiError } from '../../api/client'
import { recovery } from '../../auth/AuthContext'
import { Button, Notice } from '../../components/ui/basic'
import { errorMessage } from '../../components/ui/feedback'
import { Field, Input } from '../../components/ui/form'
import AuthLayout from './AuthLayout'

/** The 429 message says how long to wait, for example "Please wait 42s before requesting another code". */
export function secondsFrom(message: string) {
  const m = /(\d+)\s*s/.exec(message)
  return m ? Number(m[1]) : 60
}

export function useCountdown() {
  const [left, setLeft] = useState(0)
  useEffect(() => {
    if (left <= 0) return
    const t = window.setTimeout(() => setLeft((n) => n - 1), 1000)
    return () => window.clearTimeout(t)
  }, [left])
  return [left, setLeft] as const
}

export default function ForgotPassword() {
  const navigate = useNavigate()
  const [email, setEmail] = useState(recovery.email)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ReturnType<typeof asApiError> | null>(null)
  const [left, setLeft] = useCountdown()

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await api.post('/admin/forgot-password', { email: email.trim() }, false)
      // The answer is the same when the address is not an admin address. Go on in both cases.
      recovery.email = email.trim()
      recovery.resetToken = null
      navigate('/verify-code', { replace: true })
    } catch (err) {
      const apiErr = asApiError(err)
      if (apiErr.status === 429) setLeft(secondsFrom(apiErr.message))
      setError(apiErr)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      title="Forgot password"
      subtitle="Enter the email address of your admin account. We will send you a 5-digit code."
      footer={<Link to="/login" className="font-semibold text-[#ff8a8a] hover:underline">Back to sign in</Link>}
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Email" htmlFor="email" error={error?.fieldError('email')}>
          <Input id="email" type="email" autoFocus required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" invalid={!!error?.fieldError('email')} />
        </Field>
        {error && error.status !== 422 && <Notice tone="bad">{errorMessage(error)}</Notice>}
        <Button type="submit" loading={busy} disabled={!email || left > 0} className="w-full !h-12 !text-base">
          {left > 0 ? `Wait ${left}s` : 'Send code'}
        </Button>
      </form>
    </AuthLayout>
  )
}
