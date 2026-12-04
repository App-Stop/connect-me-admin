import type { Person, Place } from '../api/types'

// All API times are UTC ISO strings. Show them in the admin's own time zone.
const dtf = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const df = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })
const nf = new Intl.NumberFormat()

export const fmtDateTime = (iso?: string | null) => (iso ? dtf.format(new Date(iso)) : '—')
export const fmtDate = (iso?: string | null) => (iso ? df.format(new Date(iso)) : '—')
export const fmtNum = (n?: number | null) => (n === null || n === undefined ? '—' : nf.format(n))

export function fmtMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount)
  } catch {
    return `${amount.toFixed(2)} ${currency}`
  }
}

export function timeAgo(iso?: string | null) {
  if (!iso) return 'Never'
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 0) return fmtDateTime(iso)
  if (s < 60) return 'Just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} h ago`
  const d = Math.round(h / 24)
  if (d < 30) return `${d} d ago`
  return fmtDate(iso)
}

/** "retry_later" -> "Retry later" */
export function humanize(s?: string | null) {
  if (!s) return '—'
  const t = s.replace(/_/g, ' ').toLowerCase()
  return t.charAt(0).toUpperCase() + t.slice(1)
}

export function personName(p?: Pick<Person, 'firstName' | 'lastName' | 'isDeleted'> | null) {
  if (!p) return 'Unknown user'
  const n = [p.firstName, p.lastName].filter(Boolean).join(' ').trim()
  if (n) return n
  return p.isDeleted ? 'Deleted user' : 'Unnamed user'
}

export function placeLine(p?: Place | null) {
  if (!p) return '—'
  const parts = [p.name, p.street, p.city, p.state, p.postalCode, p.country].filter(Boolean)
  return parts.length ? parts.join(', ') : '—'
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || '?'

// ---- Date-range helpers for the YYYY-MM-DD filters ----
/** True when `to` is earlier than `from` (the API answers 422 for that). */
export const rangeInvalid = (from?: string, to?: string) => !!from && !!to && to < from

/** Browser timezone name, sent as `timezone` with a scheduled notification. */
export const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

/** Value for an <input type="datetime-local"> from an ISO string, in local time. */
export function toLocalInput(iso: string) {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
