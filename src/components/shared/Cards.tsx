import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { ReportKind } from '../../api/hooks'
import type { AdminRef, BroadcastRow, DateDetailT, DateReport, DateRowT, DateStatus, Person, ReportStatus, Ticket, UserReport } from '../../api/types'
import { fmtDateTime, personName, placeLine, timeAgo } from '../../lib/format'
import { audienceLabel, intentionLabel, intentionTone, statusLabel, statusTone } from '../../lib/status'
import Icon from '../Icon'
import { Badge, Button } from '../ui/basic'
import { PairAvatars, PersonCell } from './People'

/** One row card. The whole card is a link, so never put another link inside it. */
export function RowCard({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="group block rounded-2xl border border-line bg-raised/60 p-4 transition hover:border-accent/45 hover:bg-raised"
    >
      {children}
    </Link>
  )
}

export function StatusBadge({ kind, status }: { kind: Parameters<typeof statusTone>[0]; status: string }) {
  return <Badge tone={statusTone(kind, status)}>{statusLabel(status)}</Badge>
}

export const Meta = ({ icon, children }: { icon: 'clock' | 'pin' | 'user'; children: ReactNode }) => (
  <span className="inline-flex items-center gap-1.5 text-xs text-muted/90">
    <Icon name={icon} className="size-3.5 shrink-0" />
    {children}
  </span>
)

/** Renders the first rows, then a "show more" button. Activity lists have no limit, so keep the DOM small. */
export function ProgressiveList<T>({ items, step = 15, render, empty }: { items: T[]; step?: number; render: (item: T, i: number) => ReactNode; empty: string }) {
  const [shown, setShown] = useState(step)
  if (!items.length) return <p className="py-6 text-center text-sm text-muted/80">{empty}</p>
  return (
    <div className="flex flex-col gap-3">
      {items.slice(0, shown).map(render)}
      {items.length > shown && (
        <Button variant="secondary" size="sm" className="self-center" onClick={() => setShown((n) => n + step)}>
          Show {Math.min(step, items.length - shown)} more ({items.length - shown} left)
        </Button>
      )}
    </div>
  )
}

// ---------- Date ----------
/** Used in the date list, the broadcast details and the user activity. */
export function DateCard({ date, perspectiveUserId }: { date: DateRowT | DateDetailT; perspectiveUserId?: string }) {
  const role = perspectiveUserId ? (date.requester._id === perspectiveUserId ? 'Requester' : date.recipient._id === perspectiveUserId ? 'Recipient' : null) : null
  return (
    <RowCard to={`/dates/${date._id}`}>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <PairAvatars a={date.requester} b={date.recipient} />
        <div className="min-w-[200px] flex-1">
          <p className="text-sm font-semibold text-snow">
            {personName(date.requester)} <span className="font-normal text-muted/70">×</span> {personName(date.recipient)}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
            <Meta icon="clock">{fmtDateTime(date.scheduledAt)}</Meta>
            <Meta icon="pin">{placeLine(date.venueLocation)}</Meta>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {role && <Badge tone="info">{role}</Badge>}
          {date.reportCount > 0 && (
            <Badge tone="bad">
              <Icon name="flag" className="size-3" />
              {date.reportCount} {date.reportCount === 1 ? 'report' : 'reports'}
            </Badge>
          )}
          <StatusBadge kind="date" status={date.status as DateStatus} />
        </div>
      </div>
    </RowCard>
  )
}

// ---------- Broadcast ----------
export function ReachNumbers({ reach }: { reach: BroadcastRow['reach'] }) {
  return (
    <span className="text-xs font-medium text-muted">
      Sent <b className="text-snow">{reach.sent}</b> · Interested <b className="text-snow">{reach.interested}</b> · Accepted <b className="text-snow">{reach.accepted}</b>
    </span>
  )
}

export function BroadcastCard({ broadcast: b }: { broadcast: BroadcastRow }) {
  return (
    <RowCard to={`/broadcasts/${b._id}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PersonCell person={b.user} />
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={intentionTone(b.preference)}>{intentionLabel(b.preference)}</Badge>
          <Badge>{audienceLabel(b.audience)}</Badge>
          <StatusBadge kind="broadcast" status={b.status} />
        </div>
      </div>
      {b.message?.trim() ? <p className="mt-3 line-clamp-2 text-sm leading-6 text-mist">“{b.message}”</p> : <p className="mt-3 text-sm italic text-muted/60">No message</p>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Meta icon="pin">{placeLine(b.venueLocation)}</Meta>
          <Meta icon="clock">{b.scheduledAt ? `Planned ${fmtDateTime(b.scheduledAt)}` : `Started ${fmtDateTime(b.createdAt)}`}</Meta>
        </div>
        <ReachNumbers reach={b.reach} />
      </div>
    </RowCard>
  )
}

// ---------- Reports (user + date, one component) ----------
export type NormReport = {
  kind: ReportKind
  id: string
  reporter: Person
  reported: Person
  reason: string
  description: string
  status: ReportStatus
  resolutionNote: string | null
  resolvedBy: AdminRef | null
  resolvedAt: string | null
  createdAt: string
  date: DateReport['date']
}

// The two kinds use different key names: reportedBy/reason vs reporter/reportReason.
export const fromUserReport = (r: UserReport): NormReport => ({
  kind: 'user',
  id: r._id,
  reporter: r.reportedBy,
  reported: r.reportedUser,
  reason: r.reason,
  description: r.description,
  // A report that was saved before the status existed has none: treat it as open.
  status: r.status ?? 'open',
  resolutionNote: r.resolutionNote,
  resolvedBy: r.resolvedBy,
  resolvedAt: r.resolvedAt,
  createdAt: r.createdAt,
  date: null,
})
export const fromDateReport = (r: DateReport): NormReport => ({
  kind: 'date',
  id: r._id,
  reporter: r.reporter,
  reported: r.reportedUser,
  reason: r.reportReason,
  description: r.description,
  status: r.status ?? 'open',
  resolutionNote: r.resolutionNote,
  resolvedBy: r.resolvedBy,
  resolvedAt: r.resolvedAt,
  createdAt: r.reportedAt,
  date: r.date,
})

export function ReportCard({ report: r }: { report: NormReport }) {
  return (
    <RowCard to={`/reports/${r.kind}/${r.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <PersonCell person={r.reporter} size={34} showEmail={false} />
          <Icon name="chevron-right" className="size-4 text-muted/60" />
          <PersonCell person={r.reported} size={34} showEmail={false} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={r.kind === 'date' ? 'info' : 'neutral'}>{r.kind === 'date' ? 'Date report' : 'User report'}</Badge>
          <StatusBadge kind="report" status={r.status} />
        </div>
      </div>
      <p className="mt-3 text-sm font-semibold text-snow">{r.reason}</p>
      <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted">{r.description || 'No description.'}</p>
      <p className="mt-2 text-xs text-muted/70">{timeAgo(r.createdAt)} · {fmtDateTime(r.createdAt)}</p>
    </RowCard>
  )
}

// ---------- Ticket ----------
export function TicketCard({ ticket: t }: { ticket: Ticket }) {
  return (
    <RowCard to={`/tickets/${t._id}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PersonCell person={t.user} />
        <StatusBadge kind="ticket" status={t.status} />
      </div>
      <p className="mt-3 text-sm font-semibold text-snow">{t.subject}</p>
      <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted">{t.description}</p>
      <p className="mt-2 text-xs text-muted/70">{timeAgo(t.createdAt)} · {fmtDateTime(t.createdAt)}</p>
    </RowCard>
  )
}
