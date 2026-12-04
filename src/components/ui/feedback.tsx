import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { UseQueryResult } from '@tanstack/react-query'
import { ApiError } from '../../api/client'
import Icon from '../Icon'
import { Button, LinkButton, Spinner } from './basic'

/** One place that turns any failure into text for the admin (chapter 14). */
export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.isNetwork) return 'No connection. Check your internet and try again.'
    if (e.status >= 500) return 'Something went wrong on the server. Try again, and tell the backend team if it keeps happening.'
    if (e.status === 403) return 'This account is not allowed to use the admin API (403).'
    return e.message
  }
  return e instanceof Error ? e.message : 'Something went wrong.'
}

// ---------- Toasts ----------
type ToastItem = { id: number; tone: 'success' | 'error' | 'info'; text: string }
type ToastApi = { success: (t: string) => void; error: (t: string) => void; info: (t: string) => void }
const ToastCtx = createContext<ToastApi | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const nextId = useRef(1)

  const push = useCallback((tone: ToastItem['tone'], text: string) => {
    const id = nextId.current++
    setItems((s) => [...s.slice(-3), { id, tone, text }])
    window.setTimeout(() => setItems((s) => s.filter((x) => x.id !== id)), tone === 'error' ? 7000 : 4000)
  }, [])

  const api = useMemo<ToastApi>(
    () => ({ success: (t) => push('success', t), error: (t) => push('error', t), info: (t) => push('info', t) }),
    [push],
  )

  const tone = {
    success: 'border-good/30 text-good',
    error: 'border-accent/45 text-[#ff9a9a]',
    info: 'border-info/30 text-info',
  }

  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-6 sm:items-end" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`pointer-events-auto flex max-w-md animate-rise items-start gap-3 rounded-2xl border bg-[#1a1313]/95 px-4 py-3 text-sm shadow-[0_12px_40px_rgba(0,0,0,0.5)] backdrop-blur ${tone[t.tone]}`}>
            <Icon name={t.tone === 'success' ? 'check' : t.tone === 'error' ? 'alert' : 'info'} className="mt-0.5 size-4 shrink-0" />
            <span className="text-snow">{t.text}</span>
            <button type="button" aria-label="Dismiss" onClick={() => setItems((s) => s.filter((x) => x.id !== t.id))} className="ml-1 text-muted hover:text-snow">
              <Icon name="x" className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

export function useToast() {
  const v = useContext(ToastCtx)
  if (!v) throw new Error('useToast outside ToastProvider')
  return v
}

// ---------- States ----------
export function Loading({ label = 'Loading…', className = '' }: { label?: string; className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-3 py-20 text-sm text-muted ${className}`}>
      <Spinner className="size-5 text-accent" />
      {label}
    </div>
  )
}

export function EmptyState({ title, text, icon = 'search' }: { title: string; text?: string; icon?: 'search' | 'check' | 'bell' }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-white/[0.05] text-muted ring-1 ring-white/10">
        <Icon name={icon} className="size-6" />
      </span>
      <p className="text-base font-semibold text-snow">{title}</p>
      {text && <p className="max-w-sm text-sm text-muted/80">{text}</p>}
    </div>
  )
}

export function ErrorState({ error, onRetry, backTo }: { error: unknown; onRetry?: () => void; backTo?: { to: string; label: string } }) {
  const e = error instanceof ApiError ? error : null
  const notFound = e?.status === 404
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-accent/10 text-[#ff8a8a] ring-1 ring-accent/30">
        <Icon name="alert" className="size-6" />
      </span>
      <div>
        <p className="text-base font-semibold text-snow">{notFound ? 'Not found' : e?.isNetwork ? 'No connection' : 'Something went wrong'}</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted/90">{errorMessage(error)}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        {backTo && (
          <LinkButton to={backTo.to} variant={notFound ? 'primary' : 'secondary'}>
            {backTo.label}
          </LinkButton>
        )}
        {onRetry && !notFound && (
          <Button variant="secondary" icon="refresh" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    </div>
  )
}

/** Shows loading / error (with back or retry) and then the loaded data. For details screens. */
export function Boundary<T>({
  query,
  backTo,
  children,
}: {
  query: UseQueryResult<T>
  backTo?: { to: string; label: string }
  children: (data: T) => ReactNode
}) {
  if (query.isPending) return <Loading />
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} backTo={backTo} />
  return <>{children(query.data)}</>
}

/** Frame for list screens: keeps the old rows on screen (dimmed) while a new page loads. */
export function ListFrame({
  query,
  isEmpty,
  emptyTitle = 'Nothing found',
  emptyText = 'Try other filters.',
  children,
}: {
  query: Pick<UseQueryResult, 'isPending' | 'isError' | 'error' | 'refetch' | 'isPlaceholderData' | 'isFetching'>
  isEmpty: boolean
  emptyTitle?: string
  emptyText?: string
  children: ReactNode
}) {
  if (query.isPending) return <Loading />
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />
  if (isEmpty) return <EmptyState title={emptyTitle} text={emptyText} />
  return <div className={`transition-opacity ${query.isPlaceholderData && query.isFetching ? 'pointer-events-none opacity-50' : ''}`}>{children}</div>
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="text-sm font-medium text-[#ff8a8a] hover:underline">
      {children}
    </Link>
  )
}
