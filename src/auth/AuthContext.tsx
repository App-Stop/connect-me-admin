import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ApiError, api, onUnauthorized, request, tokenStore } from '../api/client'
import type { Admin } from '../api/types'

type Status = 'loading' | 'authed' | 'anon' | 'offline'

type AuthValue = {
  status: Status
  admin: Admin | null
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  retry: () => void
}

const Ctx = createContext<AuthValue | null>(null)

function deviceInfo() {
  const ua = navigator.userAgent
  const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser'
  const os = /Windows/.test(ua) ? 'windows' : /Mac OS/.test(ua) ? 'mac' : /Android/.test(ua) ? 'android' : /Linux/.test(ua) ? 'linux' : 'other'
  return { deviceIdentity: `web-${browser.toLowerCase()}-${os}`, deviceModel: browser, appVersion: '1.0.0' }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const [status, setStatus] = useState<Status>(tokenStore.get() ? 'loading' : 'anon')
  const [admin, setAdmin] = useState<Admin | null>(null)
  const [attempt, setAttempt] = useState(0)

  // Any 401 anywhere: the client already deleted the token. Show the login screen.
  useEffect(() => {
    onUnauthorized(() => {
      setAdmin(null)
      setStatus('anon')
      qc.clear()
    })
    return () => onUnauthorized(null)
  }, [qc])

  // On start, check that the saved token still works (chapter 2, section 6).
  useEffect(() => {
    if (!tokenStore.get()) {
      setStatus('anon')
      return
    }
    let cancelled = false
    setStatus('loading')
    api
      .get<{ admin: Admin }>('/admin/me')
      .then((r) => {
        if (cancelled) return
        setAdmin(r.data.admin)
        setStatus('authed')
      })
      .catch((e: unknown) => {
        if (cancelled) return
        // 401 is handled by the client. "No connection" must not delete the token.
        if (e instanceof ApiError && e.isNetwork) setStatus('offline')
        else if (!tokenStore.get()) setStatus('anon')
        else setStatus('offline')
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  const login = useCallback(async (email: string, password: string) => {
    const res = await request<{ token: string; admin: Admin }>('POST', '/admin/login', {
      auth: false,
      body: { email: email.trim(), password, deviceInfo: deviceInfo() },
    })
    tokenStore.set(res.data.token)
    setAdmin(res.data.admin)
    setStatus('authed')
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout', {})
    } catch {
      /* a failed or repeated logout (401) counts as done */
    }
    tokenStore.clear()
    setAdmin(null)
    setStatus('anon')
    qc.clear()
  }, [qc])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  const value = useMemo(() => ({ status, admin, login, logout, retry }), [status, admin, login, logout, retry])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth outside AuthProvider')
  return v
}

/** Reset token lives in memory only (chapter 2, section 7.2). */
export const recovery: { email: string; resetToken: string | null } = { email: '', resetToken: null }
