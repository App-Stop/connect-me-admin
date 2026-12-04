import type { Tone } from '../components/ui/basic'
import { humanize } from './format'

type Kind = 'date' | 'broadcast' | 'report' | 'ticket' | 'subscription' | 'notification' | 'invitation' | 'verification'

const map: Record<Kind, Record<string, Tone>> = {
  date: { pending: 'info', active: 'good', completed: 'good', cancelled: 'bad', expired: 'neutral' },
  broadcast: { active: 'good', ended: 'neutral', expired: 'neutral' },
  report: { open: 'brand', under_review: 'warn', resolved: 'good', dismissed: 'neutral' },
  ticket: { open: 'brand', in_progress: 'warn', resolved: 'good' },
  subscription: { active: 'good', cancelled: 'warn', in_grace_period: 'warn', on_hold: 'bad', paused: 'info', expired: 'neutral', pending: 'info' },
  notification: { scheduled: 'info', processing: 'warn', sent: 'good', failed: 'bad', cancelled: 'neutral' },
  invitation: { requested: 'info', accepted: 'good', rejected: 'bad', cancelled: 'neutral', expired: 'neutral' },
  verification: { verified: 'good', failed: 'bad', unverified: 'neutral' },
}

export const statusTone = (kind: Kind, status: string): Tone => map[kind][status] ?? 'neutral'
export const statusLabel = (status: string) => humanize(status)

export const intentionLabel = (v?: string | null) =>
  v === 'casual_dating' ? 'Casual dating' : v === 'serious_dating' ? 'Serious dating' : v === 'hookup' ? 'Hookup' : v === 'all' ? 'All intentions' : humanize(v)

export const intentionTone = (v?: string | null): Tone => (v === 'hookup' ? 'hookup' : v === 'casual_dating' ? 'warn' : v === 'serious_dating' ? 'brand' : 'neutral')

export const audienceLabel = (v: string) =>
  ({ everyone: 'Everyone', connections_only: 'Connections only', dates_only: 'Dates only', all: 'All users', premium: 'ConnectMe+ users', free: 'Free users' })[v] ?? humanize(v)
