/**
 * Single fetch wrapper for every admin call (chapter 1 + 14).
 * - sends the token in the Authorization header
 * - never sends an empty filter
 * - turns every failure into an ApiError so one handler can deal with it
 */

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'https://api.dev.connectme.appstopworkforce.com').replace(/\/+$/, '')

const TOKEN_KEY = 'connectme-admin-token'

export const tokenStore = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },
  set(token: string) {
    try {
      localStorage.setItem(TOKEN_KEY, token)
    } catch {
      /* storage can be blocked */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY)
    } catch {
      /* ignore */
    }
  },
}

export type FieldError = { path: string; message: string }

export class ApiError extends Error {
  status: number
  errors: FieldError[]
  constructor(status: number, message: string, errors: FieldError[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
  /** Error text for one field, e.g. fieldError('resolutionNote') matches `body.resolutionNote`. */
  fieldError(name: string): string | undefined {
    return this.errors.find((e) => e.path === `body.${name}` || e.path === `query.${name}` || e.path === name)?.message
  }
  /** Validation errors that no form field claimed. */
  unclaimed(names: string[]): FieldError[] {
    return this.errors.filter((e) => !names.some((n) => e.path === `body.${n}` || e.path === `query.${n}` || e.path === n))
  }
  get isNetwork() {
    return this.status === 0
  }
}

export const asApiError = (e: unknown): ApiError =>
  e instanceof ApiError ? e : new ApiError(0, e instanceof Error ? e.message : 'Something went wrong')

export type Envelope<T> = { success: boolean; message: string; data: T }

type Query = Record<string, string | number | boolean | undefined | null | (string | number)[]>

export function buildQuery(query?: Query): string {
  if (!query) return ''
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null) continue
    if (Array.isArray(v)) {
      v.forEach((x) => String(x) !== '' && sp.append(k, String(x)))
      continue
    }
    if (typeof v === 'string' && v.trim() === '') continue
    sp.append(k, String(v))
  }
  const s = sp.toString()
  return s ? `?${s}` : ''
}

let unauthorizedHandler: (() => void) | null = null
export function onUnauthorized(fn: (() => void) | null) {
  unauthorizedHandler = fn
}

type Options = { query?: Query; body?: unknown; auth?: boolean; signal?: AbortSignal }

export async function request<T = undefined>(method: string, path: string, opts: Options = {}): Promise<Envelope<T>> {
  const { query, body, auth = true, signal } = opts
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const token = tokenStore.get()
  if (auth && token) headers.Authorization = `Bearer ${token}`

  let res: Response
  try {
    res = await fetch(`${API_BASE_URL}${path}${buildQuery(query)}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    })
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e
    throw new ApiError(0, 'No connection')
  }

  let json: { success?: boolean; message?: string; data?: T; error?: FieldError[] } | null = null
  try {
    json = await res.json()
  } catch {
    json = null
  }

  if (!res.ok || json?.success === false) {
    const err = new ApiError(res.status, json?.message ?? `Request failed (${res.status})`, Array.isArray(json?.error) ? json!.error : [])
    // 401 anywhere (except the login call itself) ends the session.
    if (res.status === 401 && auth) {
      tokenStore.clear()
      unauthorizedHandler?.()
    }
    throw err
  }
  return { success: true, message: json?.message ?? '', data: json?.data as T }
}

export const api = {
  get: <T>(path: string, query?: Query, signal?: AbortSignal) => request<T>('GET', path, { query, signal }),
  post: <T = undefined>(path: string, body?: unknown, auth = true) => request<T>('POST', path, { body: body ?? {}, auth }),
  patch: <T = undefined>(path: string, body: unknown) => request<T>('PATCH', path, { body }),
}
