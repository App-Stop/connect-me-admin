import { Link, useParams } from 'react-router-dom'
import { useDate, useDates } from '../api/hooks'
import type { DateDetailT, DateStatus, Person } from '../api/types'
import { DateCard, Meta, StatusBadge } from '../components/shared/Cards'
import { PersonCell } from '../components/shared/People'
import { Badge, Card, Detail, DetailGrid, PageHeader } from '../components/ui/basic'
import { Boundary, ListFrame } from '../components/ui/feedback'
import { SearchBox } from '../components/ui/form'
import { DateRange, FilterBar, Pagination, StatusTabs } from '../components/ui/list'
import Icon from '../components/Icon'
import { fmtDateTime, humanize, personName, placeLine } from '../lib/format'
import { apiParams } from '../lib/params'
import { useListParams } from '../lib/useListParams'

const STATUSES: DateStatus[] = ['pending', 'active', 'completed', 'cancelled', 'expired']
const ALLOWED = ['status', 'search', 'from', 'to', 'scheduledFrom', 'scheduledTo', 'page'] as const
const RANGES = [['from', 'to'], ['scheduledFrom', 'scheduledTo']] as const

export function Dates() {
  const { params, set, clear } = useListParams()
  const status = STATUSES.includes(params.status as DateStatus) ? params.status! : 'all'
  const q = useDates(apiParams(params, ALLOWED, RANGES, { status: status === 'all' ? undefined : status }))
  const c = q.data?.counts
  const all = c ? STATUSES.reduce((n, k) => n + c[k], 0) : undefined

  return (
    <>
      <PageHeader title="Dates" subtitle="All dates, what happened in each one, and the reports about it. This screen only reads data." />
      <div className="mb-4">
        <StatusTabs
          active={status}
          onChange={(k) => set({ status: k === 'all' ? undefined : k })}
          items={[{ key: 'all', label: 'All', count: all }, ...STATUSES.map((k) => ({ key: k, label: humanize(k), count: c?.[k] }))]}
        />
      </div>
      <FilterBar onReset={clear} canReset={Object.keys(params).length > 0}>
        <SearchBox value={params.search ?? ''} onChange={(v) => set({ search: v })} placeholder="Search name or email of either person" />
        <DateRange label="Created" from={params.from} to={params.to} onFrom={(v) => set({ from: v })} onTo={(v) => set({ to: v })} />
        <DateRange label="Planned for" from={params.scheduledFrom} to={params.scheduledTo} onFrom={(v) => set({ scheduledFrom: v })} onTo={(v) => set({ scheduledTo: v })} />
      </FilterBar>

      <ListFrame query={q} isEmpty={q.data?.dates.length === 0} emptyTitle="No dates found">
        <div className="flex flex-col gap-3">{q.data?.dates.map((d) => <DateCard key={d._id} date={d} />)}</div>
      </ListFrame>
      {q.data && <Pagination pagination={q.data.pagination} onPage={(p) => set({ page: String(p) }, true)} />}
    </>
  )
}

// ---------- Details ----------
function Timeline({ steps }: { steps: { label: string; at: string | null }[] }) {
  return (
    <ol className="mt-4 space-y-0">
      {steps.map((s, i) => (
        <li key={s.label} className="relative flex gap-3 pb-4 last:pb-0">
          {i < steps.length - 1 && <span className={`absolute left-[9px] top-5 h-full w-px ${s.at ? 'bg-accent/50' : 'bg-white/10'}`} />}
          <span className={`relative mt-0.5 flex size-[19px] shrink-0 items-center justify-center rounded-full ring-2 ${s.at ? 'bg-accent text-white ring-accent/30' : 'bg-transparent text-transparent ring-white/15'}`}>
            <Icon name="check" className="size-3" strokeWidth={3} />
          </span>
          <div>
            <p className={`text-sm font-semibold ${s.at ? 'text-snow' : 'text-muted/60'}`}>{s.label}</p>
            <p className="text-xs text-muted/80">{s.at ? fmtDateTime(s.at) : 'Not yet'}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

function PersonPanel({ role, person, progress }: { role: string; person: Person; progress: DateDetailT['participantProgress']['requester'] | undefined }) {
  return (
    <div className="rounded-2xl border border-line bg-raised/50 p-5">
      <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted/60">{role}</p>
      <PersonCell person={person} link size={48} />
      <Timeline
        steps={[
          { label: 'On the way', at: progress?.enrouteAt ?? null },
          { label: 'Arrived', at: progress?.arrivedAt ?? null },
          { label: 'Finished', at: progress?.completedAt ?? null },
        ]}
      />
    </div>
  )
}

export function DateDetail() {
  const { id = '' } = useParams()
  const q = useDate(id)

  return (
    <Boundary query={q} backTo={{ to: '/dates', label: 'Back to dates' }}>
      {(d) => {
        // The cancelledBy and report ids are plain ids: find the names in the two people of the date.
        const nameOf = (pid: string) => (pid === d.requester._id ? personName(d.requester) : pid === d.recipient._id ? personName(d.recipient) : 'Unknown user')
        const roleOf = (pid: string) => (pid === d.requester._id ? 'requester' : pid === d.recipient._id ? 'recipient' : null)
        return (
          <>
            <PageHeader
              back={{ to: '/dates', label: 'Dates' }}
              title={
                <span className="flex flex-wrap items-center gap-3">
                  Date
                  <StatusBadge kind="date" status={d.status} />
                </span>
              }
              subtitle={`${personName(d.requester)} and ${personName(d.recipient)}`}
            />
            <div className="space-y-6 animate-rise">
              <Card title="Venue and time">
                <DetailGrid>
                  <Detail label="Venue" wide>{placeLine(d.venueLocation)}</Detail>
                  <Detail label="Starts">{fmtDateTime(d.scheduledAt)}</Detail>
                  <Detail label="Created">{fmtDateTime(d.createdAt)}</Detail>
                  <Detail label="Updated">{fmtDateTime(d.updatedAt)}</Detail>
                  <Detail label="Reports">{d.reportCount > 0 ? <Badge tone="bad">{d.reportCount}</Badge> : '0'}</Detail>
                </DetailGrid>
              </Card>

              <div className="grid gap-6 md:grid-cols-2">
                <PersonPanel role="Requester · made the plan" person={d.requester} progress={d.participantProgress?.requester} />
                <PersonPanel role="Recipient · got the plan" person={d.recipient} progress={d.participantProgress?.recipient} />
              </div>

              {d.request && (
                <Card title="Date plan">
                  <DetailGrid>
                    <Detail label="Type">{humanize(d.request.type)}</Detail>
                    <Detail label="Source">
                      {d.request.source === 'broadcast' ? <Badge tone="info">From a broadcast</Badge> : <Badge>Sent directly</Badge>}
                    </Detail>
                    <Detail label="Status">{humanize(d.request.status)}</Detail>
                    <Detail label="Sent">{fmtDateTime(d.request.createdAt)}</Detail>
                    <Detail label="Answered">{fmtDateTime(d.request.respondedAt)}</Detail>
                  </DetailGrid>
                </Card>
              )}

              {/* Only shown when the date was cancelled. */}
              {d.cancellation && (
                <Card title="Cancellation">
                  <DetailGrid>
                    <Detail label="Cancelled by">
                      {nameOf(d.cancellation.cancelledBy)}
                      {roleOf(d.cancellation.cancelledBy) && <span className="ml-2 text-xs font-normal text-muted/70">({roleOf(d.cancellation.cancelledBy)})</span>}
                    </Detail>
                    <Detail label="Time">{fmtDateTime(d.cancellation.cancelledAt)}</Detail>
                    {/* A reason that is not in the fixed list (for example "The account was deleted") shows as it is. */}
                    <Detail label="Reason">{d.cancellation.reason}</Detail>
                    <Detail label="Note" wide>{d.cancellation.description ?? <span className="text-muted/70">No note</span>}</Detail>
                  </DetailGrid>
                </Card>
              )}

              <Card title={`Reports about this date (${d.reports.length})`} action={<Link to="/reports/date" className="text-sm font-semibold text-[#ff8a8a] hover:underline">Open date reports</Link>}>
                {d.reports.length === 0 ? (
                  <p className="text-sm text-muted/80">Nobody reported this date.</p>
                ) : (
                  <ul className="space-y-3">
                    {d.reports.map((r) => (
                      <li key={r._id} className="rounded-2xl border border-line bg-raised/50 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-snow">{r.reportReason}</p>
                          <span className="text-xs text-muted/80">{fmtDateTime(r.reportedAt)}</span>
                        </div>
                        <div className="mt-1"><Meta icon="user">{nameOf(r.reporterId)} reported {nameOf(r.reportedUserId)}</Meta></div>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">{r.description || 'No description.'}</p>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-4 text-xs text-muted/70">To read or change the status of a report, use the date reports screen.</p>
              </Card>
            </div>
          </>
        )
      }}
    </Boundary>
  )
}
