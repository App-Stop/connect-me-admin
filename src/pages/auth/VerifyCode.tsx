import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { api, asApiError } from '../../api/client'
import { recovery } from '../../auth/AuthContext'
import { Button, Notice } from '../../components/ui/basic'
import { errorMessage } from '../../components/ui/feedback'
import { Field, Input } from '../../components/ui/form'
import AuthLayout from './AuthLayout'
import { secondsFrom, useCountdown } from './ForgotPassword'

export default function VerifyCode() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ReturnType<typeof asApiError> | null>(null)
  const [sent, setSent] = useState(false)
  const [left, setLeft] = useCountdown()

  if (!recovery.email) return <Navigate to="/forgot-password" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const res = await api.post<{ resetToken: string }>('/admin/verify-otp', { email: recovery.email, code }, false)
      recovery.resetToken = res.data.resetToken // memory only, never on disk
      navigate('/reset-password', { replace: true })
    } catch (err) {
      setError(asApiError(err))
      setBusy(false)
    }
  }

  async function resend() {
    setSent(false)
    setError(null)
    try {
      await api.post('/admin/forgot-password', { email: recovery.email }, false)
      setSent(true)
      setCode('')
      setLeft(60)
    } catch (err) {
      const apiErr = asApiError(err)
      if (apiErr.status === 429) setLeft(secondsFrom(apiErr.message))
      setError(apiErr)
    }
  }

  const tooMany = error?.status === 400 && /too many/i.test(error.message)

  return (
    <AuthLayout
      title="Enter the code"
      subtitle={<>We sent a 5-digit code to <b className="text-snow">{recovery.email}</b>. It is valid for 10 minutes.</>}
      footer={<Link to="/forgot-password" className="font-semibold text-[#ff8a8a] hover:underline">Use another email</Link>}
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Code" htmlFor="code" error={error?.fieldError('code')}>
          <Input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={5}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 5))}
            placeholder="12345"
            className="text-center text-2xl font-bold tracking-[0.6em]"
            invalid={!!error?.fieldError('code')}
          />
        </Field>
        {sent && <Notice tone="info">A new code was sent. The old code does not work any more.</Notice>}
        {error && error.status !== 422 && (
          <Notice tone="bad">
            {errorMessage(error)}
            {tooMany && (
              <>
                {' '}
                <Link to="/forgot-password" className="font-semibold underline">Start again</Link>
              </>
            )}
          </Notice>
        )}
        <Button type="submit" loading={busy} disabled={code.length !== 5} className="w-full !h-12 !text-base">
          Verify code
        </Button>
        <Button variant="ghost" onClick={resend} disabled={left > 0} className="w-full">
          {left > 0 ? `Send a new code in ${left}s` : 'Send a new code'}
        </Button>
      </form>
    </AuthLayout>
  )
}
