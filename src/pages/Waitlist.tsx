import { Link } from 'react-router-dom'
import { useWaitlist } from '../api/hooks'
import { Avatar, Badge, PageHeader } from '../components/ui/basic'
import { ListFrame } from '../components/ui/feedback'
import { SearchBox } from '../components/ui/form'
import { DateRange, FilterBar, Pagination, StatusTabs } from '../components/ui/list'
import { fmtDate, fmtDateTime, personName } from '../lib/format'
import { apiParams } from '../lib/params'
import { useListParams } from '../lib/useListParams'

// The tab is only for the screen. It sets `signedUp`; the All tab sends nothing.
const TAB_SIGNED_UP: Record<string, string | undefined> = { all: undefined, 'signed-up': 'true', waiting: 'false' }
const ALLOWED = ['search', 'from', 'to', 'page'] as const

export default function Waitlist() {
  const { params, set, clear } = useListParams()
  const tab = params.tab && params.tab in TAB_SIGNED_UP ? params.tab : 'all'
  const q = useWaitlist(apiParams(params, ALLOWED, [['from', 'to']], { signedUp: TAB_SIGNED_UP[tab] }))
  const counts = q.data?.counts
  const filtered = !!(params.search || params.from || params.to)

  return (
    <>
      <PageHeader title="Waitlist" subtitle="People who left an email and a city on the website. This screen only reads data: an admin cannot add, change or delete an entry." />

      <div className="mb-4">
        <StatusTabs
          active={tab}
          onChange={(k) => set({ tab: k === 'all' ? undefined : k })}
          items={[
            { key: 'all', label: 'All', count: counts?.total },
            { key: 'signed-up', label: 'Signed up', count: counts?.signedUp },
            { key: 'waiting', label: 'Waiting', count: counts?.waiting },
          ]}
        />
      </div>

      <FilterBar onReset={clear} canReset={Object.keys(params).length > 0}>
        <SearchBox value={params.search ?? ''} onChange={(v) => set({ search: v })} placeholder="Search email or city" />
        <DateRange label="Joined" from={params.from} to={params.to} onFrom={(v) => set({ from: v })} onTo={(v) => set({ to: v })} />
      </FilterBar>

      <section className="surface overflow-hidden">
        <ListFrame
          query={q}
          isEmpty={q.data?.entries.length === 0}
          emptyTitle="No entries"
          emptyText={filtered || tab !== 'all' ? 'No entry matches these filters.' : 'Nobody joined the waitlist yet.'}
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="border-b border-line">
                <tr>
                  <th className="th">Email</th>
                  <th className="th">City</th>
                  <th className="th">Joined</th>
                  <th className="th">Account</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {q.data?.entries.map((e) => (
                  <tr key={e._id}>
                    <td className="td font-medium text-snow">{e.email}</td>
                    {/* Free text: show it as typed, never group by city. */}
                    <td className="td text-mist">{e.city}</td>
                    <td className="td whitespace-nowrap text-muted" title={fmtDateTime(e.createdAt)}>{fmtDate(e.createdAt)}</td>
                    <td className="td">
                      {e.user ? (
                        <div className="flex items-center gap-3">
                          <Avatar name={personName(e.user)} size={32} />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              {/* A new account often has no name: show its email then. */}
                              <Link to={`/users/${e.user._id}`} className="truncate text-sm font-semibold text-snow hover:underline">
                                {[e.user.firstName, e.user.lastName].filter(Boolean).join(' ') || e.user.email || e.email}
                              </Link>
                              {e.user.isDeleted && <Badge tone="bad">Deleted</Badge>}
                            </div>
                            <p className="text-xs text-muted/80">Signed up {fmtDate(e.claimedAt)}</p>
                          </div>
                        </div>
                      ) : (
                        <Badge tone="warn">Waiting</Badge>
                      )}
                    </td>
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
