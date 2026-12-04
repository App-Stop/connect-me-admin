import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useOverview } from '../api/hooks'
import Icon, { type IconName } from '../components/Icon'
import { Badge, Button, Notice, PageHeader } from '../components/ui/basic'
import { Boundary } from '../components/ui/feedback'
import { fmtMoney, fmtNum, humanize } from '../lib/format'

type Row = { label: string; value: number; to?: string }

function StatCard({
  title,
  icon,
  value,
  caption,
  to,
  rows,
  queue,
  children,
}: {
  title: string
  icon: IconName
  value: ReactNode
  caption: string
  to?: string
  rows?: Row[]
  queue?: boolean
  children?: ReactNode
}) {
  const head = (
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted/80">{title}</p>
        <p className={`mt-3 text-[44px] font-[800] leading-none tracking-tight tabular-nums ${queue ? 'text-gradient-brand' : 'text-snow'}`}>{value}</p>
        <p className="mt-2 text-sm text-muted">{caption}</p>
      </div>
      <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ring-1 ${queue ? 'bg-accent/15 text-accent ring-accent/35' : 'bg-white/[0.05] text-muted ring-white/10'}`}>
        <Icon name={icon} className="size-5" />
      </span>
    </div>
  )

  return (
    <article
      className={`group relative flex flex-col gap-5 rounded-3xl border p-6 transition ${
        queue ? 'border-accent/35 bg-gradient-to-b from-accent/[0.09] to-panel/80 shadow-[0_0_40px_rgba(240,61,61,0.08)]' : 'border-line bg-panel/80'
      } ${to ? 'hover:border-accent/50' : ''}`}
    >
      {to ? (
        <Link to={to} className="block rounded-2xl after:absolute after:inset-0 after:rounded-3xl after:content-['']" aria-label={`${title}: open`}>
          {head}
        </Link>
      ) : (
        head
      )}
      {rows && (
        // Short lists use two columns. Long lists use one, so a label never wraps.
        <dl className={`relative z-10 grid gap-x-6 gap-y-2.5 border-t border-line pt-4 ${rows.length <= 4 ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {rows.map((r) => (
            <div key={r.label} className="flex items-baseline justify-between gap-3 whitespace-nowrap text-sm">
              <dt className="text-muted/80">{r.label}</dt>
              <dd className="font-semibold tabular-nums text-snow">
                {r.to ? (
                  <Link to={r.to} className="hover:text-accent hover:underline">
                    {fmtNum(r.value)}
                  </Link>
                ) : (
                  fmtNum(r.value)
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {children}
    </article>
  )
}

export default function Overview() {
  const q = useOverview()

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="The main numbers of the platform. They are not live: press refresh to load them again."
        actions={
          <>
            {q.dataUpdatedAt > 0 && <span className="text-xs text-muted/70">Updated {new Date(q.dataUpdatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>}
            <Button variant="secondary" icon="refresh" loading={q.isFetching && !q.isPending} onClick={() => q.refetch()}>
              Refresh
            </Button>
          </>
        }
      />

      <Boundary query={q}>
        {(d) => {
          const s = d.subscriptions
          const planKeys = Object.keys(s.premiumByPlan)
          return (
            <div className="space-y-10 animate-rise">
              {/* The three queues: work that waits for an admin. */}
              <section aria-labelledby="queues">
                <h2 id="queues" className="mb-4 text-sm font-bold uppercase tracking-[0.14em] text-muted/70">Needs your attention</h2>
                <div className="grid gap-5 md:grid-cols-3">
                  <StatCard
                    queue
                    title="User reports"
                    icon="flag"
                    value={d.userReports.open}
                    caption="open reports"
                    to="/reports/user?status=open"
                    rows={[
                      { label: 'Under review', value: d.userReports.under_review },
                      { label: 'Resolved', value: d.userReports.resolved },
                      { label: 'Dismissed', value: d.userReports.dismissed },
                      { label: 'Total', value: d.userReports.total },
                    ]}
                  />
                  <StatCard
                    queue
                    title="Date reports"
                    icon="calendar"
                    value={d.dateReports.open}
                    caption="open reports"
                    to="/reports/date?status=open"
                    rows={[
                      { label: 'Under review', value: d.dateReports.under_review },
                      { label: 'Resolved', value: d.dateReports.resolved },
                      { label: 'Dismissed', value: d.dateReports.dismissed },
                      { label: 'Total', value: d.dateReports.total },
                    ]}
                  />
                  <StatCard
                    queue
                    title="Support tickets"
                    icon="lifebuoy"
                    value={d.supportTickets.open}
                    caption="open tickets"
                    to="/tickets?status=open"
                    rows={[
                      { label: 'In progress', value: d.supportTickets.in_progress },
                      { label: 'Resolved', value: d.supportTickets.resolved },
                      { label: 'Total', value: d.supportTickets.total },
                    ]}
                  />
                </div>
              </section>

              <section aria-labelledby="platform">
                <h2 id="platform" className="mb-4 text-sm font-bold uppercase tracking-[0.14em] text-muted/70">Platform</h2>
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  <StatCard
                    title="Users"
                    icon="users"
                    value={fmtNum(d.users.total)}
                    caption="accounts that are not deleted"
                    to="/users"
                    rows={[
                      { label: 'New · 24 hours', value: d.users.new.last24Hours },
                      { label: 'New · 7 days', value: d.users.new.last7Days },
                      { label: 'New · 30 days', value: d.users.new.last30Days },
                      { label: 'Deactivated', value: d.users.deactivated, to: '/users?tab=deactivated' },
                    ]}
                  >
                    {/* "deleted" is not part of "total": show it on its own. */}
                    <Link to="/users?tab=deleted" className="relative z-10 flex items-center justify-between rounded-2xl border border-line bg-white/[0.03] px-4 py-3 text-sm transition hover:border-accent/40">
                      <span className="text-muted">Deleted accounts <span className="text-muted/60">(not in the total)</span></span>
                      <span className="font-bold tabular-nums text-snow">{fmtNum(d.users.deleted)}</span>
                    </Link>
                  </StatCard>

                  <StatCard
                    title="Dates"
                    icon="calendar"
                    value={fmtNum(d.dates.total)}
                    caption="all dates"
                    to="/dates"
                    rows={(['pending', 'active', 'completed', 'cancelled', 'expired'] as const).map((k) => ({ label: humanize(k), value: d.dates[k], to: `/dates?status=${k}` }))}
                  />

                  <StatCard
                    title="Broadcasts"
                    icon="broadcast"
                    value={fmtNum(d.broadcasts.total)}
                    caption="all broadcasts"
                    to="/broadcasts"
                    rows={[
                      { label: 'Active now', value: d.broadcasts.active, to: '/broadcasts?status=active' },
                      { label: 'Ended', value: d.broadcasts.ended, to: '/broadcasts?status=ended' },
                      { label: 'Expired', value: d.broadcasts.expired, to: '/broadcasts?status=expired' },
                      { label: 'Started · 24 hours', value: d.broadcasts.started.last24Hours },
                      { label: 'Started · 7 days', value: d.broadcasts.started.last7Days },
                      { label: 'Started · 30 days', value: d.broadcasts.started.last30Days },
                    ]}
                  />

                  {d.waitlist && (
                    <StatCard
                      title="Waitlist"
                      icon="mail"
                      value={fmtNum(d.waitlist.total)}
                      caption="people on the website waitlist"
                      to="/waitlist"
                      rows={[
                        { label: 'Signed up', value: d.waitlist.signedUp, to: '/waitlist?tab=signed-up' },
                        { label: 'Waiting', value: d.waitlist.waiting, to: '/waitlist?tab=waiting' },
                        // These count back from now: they do not open a date filter.
                        { label: 'New · 24 hours', value: d.waitlist.new.last24Hours },
                        { label: 'New · 7 days', value: d.waitlist.new.last7Days },
                        { label: 'New · 30 days', value: d.waitlist.new.last30Days },
                      ]}
                    />
                  )}

                  <StatCard
                    title="Subscriptions"
                    icon="card"
                    value={fmtNum(s.premium)}
                    caption="ConnectMe+ users with access now"
                    to="/subscriptions"
                    rows={[
                      // One card per plan, built from the keys that the response has.
                      ...planKeys.map((k) => ({ label: `${humanize(k)} plan`, value: s.premiumByPlan[k] ?? 0 })),
                      ...Object.keys(s.premiumByPlatform).map((k) => ({ label: humanize(k), value: s.premiumByPlatform[k] ?? 0 })),
                    ]}
                  >
                    <dl className="relative z-10 grid grid-cols-2 gap-x-6 gap-y-2.5 border-t border-line pt-4 text-sm">
                      {(['active', 'expired', 'cancelled', 'in_grace_period', 'on_hold', 'paused', 'pending'] as const).map((k) => (
                        <div key={k} className="flex items-baseline justify-between gap-3 whitespace-nowrap">
                          <dt className="text-muted/80">{humanize(k)}</dt>
                          <dd className="font-semibold tabular-nums text-snow">
                            <Link to={`/subscriptions?status=${k}`} className="hover:text-accent hover:underline">{fmtNum(s[k])}</Link>
                          </dd>
                        </div>
                      ))}
                      <div className="col-span-2 flex items-baseline justify-between gap-3 border-t border-line pt-2.5">
                        <dt className="text-muted/80">All records</dt>
                        <dd className="font-semibold tabular-nums text-snow">{fmtNum(s.total)}</dd>
                      </div>
                    </dl>
                  </StatCard>

                  <StatCard
                    title="Account deletions"
                    icon="user"
                    value={fmtNum(d.accountDeletions.total)}
                    caption="accounts deleted by their owners"
                    rows={[
                      { label: 'Last 7 days', value: d.accountDeletions.last7Days },
                      { label: 'Last 30 days', value: d.accountDeletions.last30Days },
                    ]}
                  />
                </div>
              </section>

              {/* Revenue is an estimate from list prices. It is not money that the platform received. */}
              <section aria-labelledby="revenue" className="surface p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 id="revenue" className="text-sm font-bold uppercase tracking-[0.14em] text-muted/70">Recurring revenue</h2>
                    <Badge tone="warn" className="mt-3">Estimated</Badge>
                  </div>
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-white/[0.05] text-muted ring-1 ring-white/10">
                    <Icon name="trend-up" className="size-5" />
                  </span>
                </div>
                <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="text-xs text-muted/80">Estimated per month</p>
                    <p className="mt-1 text-3xl font-[800] tabular-nums text-snow">{fmtMoney(s.revenue.monthlyRecurring, s.revenue.currency)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted/80">Estimated per year</p>
                    <p className="mt-1 text-3xl font-[800] tabular-nums text-snow">{fmtMoney(s.revenue.annualRecurring, s.revenue.currency)}</p>
                  </div>
                  {Object.entries(s.revenue.byPlan).map(([k, v]) => (
                    <div key={k}>
                      <p className="text-xs text-muted/80">{humanize(k)} · {v.subscribers} {v.subscribers === 1 ? 'subscriber' : 'subscribers'}</p>
                      <p className="mt-1 text-xl font-bold tabular-nums text-snow">
                        {fmtMoney(v.monthlyRecurring, s.revenue.currency)} <span className="text-sm font-medium text-muted/70">/ month</span>
                      </p>
                    </div>
                  ))}
                </div>
                <Notice tone="info" className="mt-6">
                  This is an estimate from the list price of each plan. It counts users who are active and have renewal on, before store fees. It ignores taxes, refunds, offers and prices of other countries. It is not money that the platform received.
                </Notice>
              </section>
            </div>
          )
        }}
      </Boundary>
    </>
  )
}
