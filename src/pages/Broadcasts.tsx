import { useParams } from 'react-router-dom'
import { useBroadcast, useBroadcasts } from '../api/hooks'
import type { BroadcastStatus } from '../api/types'
import { BroadcastCard, DateCard, ReachNumbers, StatusBadge } from '../components/shared/Cards'
import { PersonCell } from '../components/shared/People'
import { Badge, Card, Detail, DetailGrid, Notice, PageHeader } from '../components/ui/basic'
import { Boundary, ListFrame } from '../components/ui/feedback'
import { SearchBox, Select } from '../components/ui/form'
import { DateRange, FilterBar, FilterItem, Pagination, StatusTabs } from '../components/ui/list'
import { fmtDateTime, humanize, placeLine } from '../lib/format'
import { apiParams } from '../lib/params'
import { audienceLabel, intentionLabel, intentionTone } from '../lib/status'
import { useListParams } from '../lib/useListParams'

const STATUSES: BroadcastStatus[] = ['active', 'ended', 'expired']
const ALLOWED = ['status', 'audience', 'preference', 'search', 'from', 'to', 'scheduledFrom', 'scheduledTo', 'page'] as const
const RANGES = [['from', 'to'], ['scheduledFrom', 'scheduledTo']] as const

export function Broadcasts() {
  const { params, set, clear } = useListParams()
  const status = STATUSES.includes(params.status as BroadcastStatus) ? params.status! : 'all'
  const q = useBroadcasts(apiParams(params, ALLOWED, RANGES, { status: status === 'all' ? undefined : status }))
  const c = q.data?.counts
  const all = c ? STATUSES.reduce((n, k) => n + c[k], 0) : undefined

  return (
    <>
      <PageHeader title="Broadcasts" subtitle="Users tell nearby users that they want a date now. This screen only reads data." />
      <div className="mb-4">
        <StatusTabs
          active={status}
          onChange={(k) => set({ status: k === 'all' ? undefined : k })}
          items={[{ key: 'all', label: 'All', count: all }, ...STATUSES.map((k) => ({ key: k, label: humanize(k), count: c?.[k] }))]}
        />
      </div>
      <FilterBar onReset={clear} canReset={Object.keys(params).length > 0}>
        {/* The search does not find the message of a broadcast. */}
        <SearchBox value={params.search ?? ''} onChange={(v) => set({ search: v })} placeholder="Search the broadcaster (name or email)" hint="Finds the broadcaster. It does not find the message." />
        <FilterItem label="Audience">
          <Select aria-label="Audience" value={params.audience ?? ''} onChange={(e) => set({ audience: e.target.value })} className="w-[170px]">
            <option value="">Any</option>
            <option value="everyone">Everyone</option>
            <option value="connections_only">Connections only</option>
            <option value="dates_only">Dates only</option>
          </Select>
        </FilterItem>
        <FilterItem label="Intention">
          <Select aria-label="Intention" value={params.preference ?? ''} onChange={(e) => set({ preference: e.target.value })} className="w-[170px]">
            <option value="">Any</option>
            <option value="all">All</option>
            <option value="casual_dating">Casual dating</option>
            <option value="serious_dating">Serious dating</option>
            <option value="hookup">Hookup</option>
          </Select>
        </FilterItem>
        <DateRange label="Started" from={params.from} to={params.to} onFrom={(v) => set({ from: v })} onTo={(v) => set({ to: v })} />
        <DateRange label="Planned for" from={params.scheduledFrom} to={params.scheduledTo} onFrom={(v) => set({ scheduledFrom: v })} onTo={(v) => set({ scheduledTo: v })} />
      </FilterBar>
      <p className="-mt-1 mb-4 text-xs text-muted/70">The search finds the broadcaster, not the text of the message.</p>

      <ListFrame query={q} isEmpty={q.data?.broadcasts.length === 0} emptyTitle="No broadcasts found">
        <div className="flex flex-col gap-3">{q.data?.broadcasts.map((b) => <BroadcastCard key={b._id} broadcast={b} />)}</div>
      </ListFrame>
      {q.data && <Pagination pagination={q.data.pagination} onPage={(p) => set({ page: String(p) }, true)} />}
    </>
  )
}

export function BroadcastDetail() {
  const { id = '' } = useParams()
  const q = useBroadcast(id)

  return (
    <Boundary query={q} backTo={{ to: '/broadcasts', label: 'Back to broadcasts' }}>
      {(b) => (
        <>
          <PageHeader
            back={{ to: '/broadcasts', label: 'Broadcasts' }}
            title={
              <span className="flex flex-wrap items-center gap-3">
                Broadcast
                <StatusBadge kind="broadcast" status={b.status} />
              </span>
            }
          />
          <div className="space-y-6 animate-rise">
            <Card title="Broadcaster">
              <PersonCell person={b.user} link size={48} />
              {b.message?.trim() ? (
                <blockquote className="mt-5 rounded-2xl border border-line bg-raised/50 p-4 text-[15px] leading-7 text-mist">“{b.message}”</blockquote>
              ) : (
                <p className="mt-5 text-sm italic text-muted/60">The broadcaster wrote no message.</p>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <Badge tone={intentionTone(b.preference)}>{intentionLabel(b.preference)}</Badge>
                <Badge>{audienceLabel(b.audience)}</Badge>
                <ReachNumbers reach={b.reach} />
              </div>
            </Card>

            <Card title="Details">
              <DetailGrid>
                <Detail label="Venue" wide>{placeLine(b.venueLocation)}</Detail>
                <Detail label="Planned time">{b.scheduledAt ? fmtDateTime(b.scheduledAt) : <span className="text-muted/70">Not planned</span>}</Detail>
                <Detail label="Started">{fmtDateTime(b.createdAt)}</Detail>
                <Detail label="Stops">{fmtDateTime(b.expiresAt)}</Detail>
                <Detail label="Ended early">{b.endedAt ? fmtDateTime(b.endedAt) : <span className="text-muted/70">No</span>}</Detail>
                <Detail label="Broadcaster place" wide>{placeLine(b.location)}</Detail>
                <Detail label="Radius">{b.radiusMi} mi</Detail>
              </DetailGrid>
            </Card>

            <Card title="Date from this broadcast">
              {b.date ? <DateCard date={b.date} /> : <p className="text-sm text-muted/80">No date. Nobody’s invitation was accepted.</p>}
            </Card>

            <Card title={`Recipients (${b.recipients.total})`}>
              {b.recipients.items.length === 0 ? (
                <p className="text-sm text-muted/80">Nobody got this broadcast.</p>
              ) : (
                <div className="-mx-2 overflow-x-auto">
                  <table className="w-full min-w-[640px]">
                    <thead className="border-b border-line">
                      <tr>
                        <th className="th">Recipient</th>
                        <th className="th">Invitation</th>
                        <th className="th">Sent</th>
                        <th className="th">Answered</th>
                        <th className="th">Cancelled</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {b.recipients.items.map((r) => (
                        <tr key={r.user._id}>
                          <td className="td"><PersonCell person={r.user} link size={34} /></td>
                          <td className="td"><StatusBadge kind="invitation" status={r.status} /></td>
                          <td className="td whitespace-nowrap text-muted">{fmtDateTime(r.sentAt)}</td>
                          <td className="td whitespace-nowrap text-muted">{fmtDateTime(r.respondedAt)}</td>
                          <td className="td whitespace-nowrap text-muted">{fmtDateTime(r.cancelledAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <Notice tone="info" className="mt-5">
                The invitation status is shown as the backend stored it. “Interested” in the reach counts only open invitations where the recipient showed interest.
              </Notice>
            </Card>
          </div>
        </>
      )}
    </Boundary>
  )
}
