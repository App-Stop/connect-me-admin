import { Link, NavLink, useNavigate, useParams } from 'react-router-dom'
import { usePlans, useSubscription, useSubscriptions } from '../api/hooks'
import type { SubscriptionStatus } from '../api/types'
import Icon from '../components/Icon'
import { StatusBadge } from '../components/shared/Cards'
import { PersonCell } from '../components/shared/People'
import { SubscriptionEvents } from '../components/shared/SubscriptionEvents'
import { Badge, Card, Detail, DetailGrid, PageHeader } from '../components/ui/basic'
import { Boundary, ErrorState, Loading, ListFrame } from '../components/ui/feedback'
import { SearchBox, Select } from '../components/ui/form'
import { DateRange, FilterBar, FilterItem, Pagination, StatusTabs } from '../components/ui/list'
import { fmtDate, fmtDateTime, fmtMoney, humanize } from '../lib/format'
import { apiParams } from '../lib/params'
import { useListParams } from '../lib/useListParams'

const STATUSES: SubscriptionStatus[] = ['active', 'cancelled', 'in_grace_period', 'on_hold', 'paused', 'expired', 'pending']
const ALLOWED = ['status', 'plan', 'platform', 'hasAccess', 'autoRenew', 'search', 'endsFrom', 'endsTo', 'from', 'to', 'page'] as const
const RANGES = [['endsFrom', 'endsTo'], ['from', 'to']] as const

function SubNav() {
  const cls = ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-4 py-2 text-sm font-semibold transition ${isActive ? 'bg-brand-b text-snow shadow-glow' : 'text-muted hover:text-snow'}`
  return (
    <div className="mb-6 inline-flex rounded-full border border-white/10 bg-white/[0.04] p-1">
      <NavLink to="/subscriptions" end className={cls}>Subscriptions</NavLink>
      <NavLink to="/subscriptions/plans" className={cls}>Plans</NavLink>
    </div>
  )
}

/** "Premium" comes from hasAccess, not from the status. */
export const AccessBadge = ({ hasAccess }: { hasAccess: boolean }) => (hasAccess ? <Badge tone="good"><Icon name="star" className="size-3" />Premium</Badge> : <Badge>No access</Badge>)

export function Subscriptions() {
  const { params, set, clear } = useListParams()
  const navigate = useNavigate()
  const plans = usePlans()
  const status = STATUSES.includes(params.status as SubscriptionStatus) ? params.status! : 'all'
  const q = useSubscriptions(apiParams(params, ALLOWED, RANGES, { status: status === 'all' ? undefined : status }))
  const c = q.data?.counts
  const all = c ? STATUSES.reduce((n, k) => n + (c[k] ?? 0), 0) : undefined

  return (
    <>
      <PageHeader title="Subscriptions" subtitle="ConnectMe+ is bought in the Apple or Google store. This screen only reads data: an admin cannot create, change or cancel a subscription." />
      <SubNav />
      <div className="mb-4">
        <StatusTabs
          active={status}
          onChange={(k) => set({ status: k === 'all' ? undefined : k })}
          items={[{ key: 'all', label: 'All', count: all }, ...STATUSES.map((k) => ({ key: k, label: humanize(k), count: c?.[k] }))]}
        />
      </div>
      <FilterBar onReset={clear} canReset={Object.keys(params).length > 0}>
        <SearchBox value={params.search ?? ''} onChange={(v) => set({ search: v })} placeholder="Search name or email" />
        <FilterItem label="Plan">
          <Select aria-label="Plan" value={params.plan ?? ''} onChange={(e) => set({ plan: e.target.value })} className="w-[150px]">
            <option value="">Any</option>
            {plans.data?.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
          </Select>
        </FilterItem>
        <FilterItem label="Store">
          <Select aria-label="Store" value={params.platform ?? ''} onChange={(e) => set({ platform: e.target.value })} className="w-[130px]">
            <option value="">Any</option>
            <option value="apple">Apple</option>
            <option value="google">Google</option>
          </Select>
        </FilterItem>
        <FilterItem label="Access now">
          <Select aria-label="Access now" value={params.hasAccess ?? ''} onChange={(e) => set({ hasAccess: e.target.value })} className="w-[130px]">
            <option value="">Any</option>
            <option value="true">Has access</option>
            <option value="false">No access</option>
          </Select>
        </FilterItem>
        <FilterItem label="Renewal">
          <Select aria-label="Renewal" value={params.autoRenew ?? ''} onChange={(e) => set({ autoRenew: e.target.value })} className="w-[120px]">
            <option value="">Any</option>
            <option value="true">On</option>
            <option value="false">Off</option>
          </Select>
        </FilterItem>
        <DateRange label="Period ends" from={params.endsFrom} to={params.endsTo} onFrom={(v) => set({ endsFrom: v })} onTo={(v) => set({ endsTo: v })} />
        <DateRange label="Created" from={params.from} to={params.to} onFrom={(v) => set({ from: v })} onTo={(v) => set({ to: v })} />
      </FilterBar>

      <section className="surface overflow-hidden">
        <ListFrame query={q} isEmpty={q.data?.subscriptions.length === 0} emptyTitle="No subscriptions found">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead className="border-b border-line">
                <tr>
                  <th className="th">User</th>
                  <th className="th">Access</th>
                  <th className="th">Status</th>
                  <th className="th">Plan</th>
                  <th className="th">Store</th>
                  <th className="th">Period ends</th>
                  <th className="th">Renewal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {q.data?.subscriptions.map((s) => (
                  <tr key={s._id} onClick={() => navigate(`/subscriptions/${s._id}`)} className="cursor-pointer transition hover:bg-white/[0.04]">
                    <td className="td"><PersonCell person={s.user} size={36} /></td>
                    <td className="td"><AccessBadge hasAccess={s.hasAccess} /></td>
                    <td className="td"><StatusBadge kind="subscription" status={s.status} /></td>
                    <td className="td capitalize">{s.planKey}</td>
                    <td className="td capitalize text-muted">{s.platform}</td>
                    <td className="td whitespace-nowrap text-muted">{fmtDate(s.currentPeriodEnd)}</td>
                    <td className="td">{s.cancelAtPeriodEnd ? <Badge tone="warn">Will not renew</Badge> : s.autoRenewStatus ? <Badge tone="good">On</Badge> : <Badge>Off</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ListFrame>
      </section>
      {q.data && <Pagination pagination={q.data.pagination} onPage={(p) => set({ page: String(p) }, true)} />}
    </>
  )
}

export function PlansPage() {
  const q = usePlans()
  return (
    <>
      <PageHeader title="Plans" subtitle="Products that a user can buy. The price is a list price only: the store sets the real price." />
      <SubNav />
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.length === 0 ? (
        <p className="text-muted">There are no plans.</p>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3 animate-rise">
          {q.data.map((p) => (
            <article key={p._id} className={`surface flex flex-col gap-5 p-6 ${p.isActive ? '' : 'opacity-70'}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-[800] text-snow">{p.label}</h2>
                  <p className="mt-0.5 font-mono text-xs text-muted/70">{p.key}</p>
                </div>
                {p.isActive ? <Badge tone="good">Active</Badge> : <Badge tone="bad">Inactive</Badge>}
              </div>
              <div>
                <p className="text-3xl font-[800] tabular-nums text-snow">{fmtMoney(p.displayPrice, p.currency)}</p>
                <p className="mt-1 text-xs text-muted/80">List price · every {p.durationDays} days</p>
              </div>
              {!p.isActive && <p className="text-sm text-[#ff9a9a]">Users cannot buy this plan. The backend also ignores the store messages of its products.</p>}
              {p.details.length > 0 && (
                <ul className="space-y-2 text-sm text-mist">
                  {p.details.map((d) => (
                    <li key={d} className="flex gap-2.5">
                      <Icon name="check" className="mt-0.5 size-4 shrink-0 text-accent" />
                      {d}
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-auto border-t border-line pt-4">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted/60">Store products</p>
                <ul className="space-y-1.5 text-xs">
                  {p.providerIds.map((x) => (
                    <li key={x.provider} className="flex items-center justify-between gap-3">
                      <span className="capitalize text-muted">{x.provider}</span>
                      <span className="truncate font-mono text-muted/80">{x.productId}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  )
}

export function SubscriptionDetail() {
  const { id = '' } = useParams()
  const q = useSubscription(id)
  return (
    <Boundary query={q} backTo={{ to: '/subscriptions', label: 'Back to subscriptions' }}>
      {(s) => (
        <>
          <PageHeader
            back={{ to: '/subscriptions', label: 'Subscriptions' }}
            title={
              <span className="flex flex-wrap items-center gap-3">
                Subscription
                <AccessBadge hasAccess={s.hasAccess} />
              </span>
            }
          />
          <div className="space-y-6 animate-rise">
            <Card title="User" action={<Link to={`/users/${s.user._id}`} className="text-sm font-semibold text-[#ff8a8a] hover:underline">Open user</Link>}>
              <PersonCell person={s.user} size={48} />
            </Card>
            <Card title="Subscription">
              <DetailGrid>
                <Detail label="Status"><StatusBadge kind="subscription" status={s.status} /></Detail>
                <Detail label="Plan"><span className="capitalize">{s.planKey}</span></Detail>
                <Detail label="Store"><span className="capitalize">{s.platform}</span></Detail>
                <Detail label="Period start">{fmtDateTime(s.currentPeriodStart)}</Detail>
                <Detail label="Period end">{fmtDateTime(s.currentPeriodEnd)}</Detail>
                <Detail label="Renewal">{s.autoRenewStatus ? 'On' : 'Off'}</Detail>
                <Detail label="Ends at period end">{s.cancelAtPeriodEnd ? 'Yes, will not renew' : 'No'}</Detail>
                <Detail label="First purchase">{fmtDateTime(s.createdAt)}</Detail>
                <Detail label="Last change">{fmtDateTime(s.updatedAt)}</Detail>
              </DetailGrid>
            </Card>
            <Card title={`Events (${s.events.total})`}>
              <SubscriptionEvents events={s.events.items} />
              <p className="mt-4 text-xs text-muted/70">This is a log of the events of this user and the store messages of the same store number. It is not a full history of old subscriptions.</p>
            </Card>
          </div>
        </>
      )}
    </Boundary>
  )
}
