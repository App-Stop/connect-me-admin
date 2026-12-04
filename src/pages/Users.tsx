import { useNavigate } from 'react-router-dom'
import { useUsers } from '../api/hooks'
import { PersonCell, VerificationBadge } from '../components/shared/People'
import { Badge, PageHeader } from '../components/ui/basic'
import { ListFrame } from '../components/ui/feedback'
import { SearchBox, Select } from '../components/ui/form'
import { DateRange, FilterBar, FilterItem, Pagination, StatusTabs } from '../components/ui/list'
import { fmtDate, timeAgo } from '../lib/format'
import { apiParams } from '../lib/params'
import { useListParams } from '../lib/useListParams'

// Each tab sets isDeleted / isDeactivated (chapter 4, section 5.2). `tab` itself is only for the screen.
const TAB_PARAMS: Record<string, { isDeleted?: string; isDeactivated?: string }> = {
  all: {},
  active: { isDeleted: 'false', isDeactivated: 'false' },
  deactivated: { isDeleted: 'false', isDeactivated: 'true' },
  deleted: { isDeleted: 'true' },
}

const ALLOWED = ['search', 'joinedFrom', 'joinedTo', 'gender', 'intention', 'page'] as const

export default function Users() {
  const { params, set, clear } = useListParams()
  const navigate = useNavigate()
  const tab = TAB_PARAMS[params.tab ?? ''] ? params.tab! : 'all'

  const q = useUsers(apiParams(params, ALLOWED, [['joinedFrom', 'joinedTo']], { ...TAB_PARAMS[tab] }))
  const counts = q.data?.counts

  const filtered = !!(params.search || params.joinedFrom || params.joinedTo || params.gender || params.intention || params.tab)

  return (
    <>
      <PageHeader title="Users" subtitle="Find a user, read the profile and stop the access." />

      <div className="mb-4">
        <StatusTabs
          active={tab}
          onChange={(k) => set({ tab: k === 'all' ? undefined : k })}
          items={[
            { key: 'all', label: 'All', count: counts?.all },
            { key: 'active', label: 'Active', count: counts?.active },
            { key: 'deactivated', label: 'Deactivated', count: counts?.deactivated },
            { key: 'deleted', label: 'Deleted', count: counts?.deleted },
          ]}
        />
      </div>

      <FilterBar onReset={clear} canReset={filtered}>
        <SearchBox value={params.search ?? ''} onChange={(v) => set({ search: v })} placeholder="Search name or email" hint="Finds the first name, last name or email. It does not find a phone number." />
        <FilterItem label="Gender">
          <Select aria-label="Gender" value={params.gender ?? ''} onChange={(e) => set({ gender: e.target.value })} className="w-[140px]">
            <option value="">Any</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </Select>
        </FilterItem>
        <FilterItem label="Intention">
          <Select aria-label="Intention" value={params.intention ?? ''} onChange={(e) => set({ intention: e.target.value })} className="w-[170px]">
            <option value="">Any</option>
            <option value="casual_dating">Casual dating</option>
            <option value="serious_dating">Serious dating</option>
            <option value="hookup">Hookup</option>
          </Select>
        </FilterItem>
        <DateRange label="Joined" from={params.joinedFrom} to={params.joinedTo} onFrom={(v) => set({ joinedFrom: v })} onTo={(v) => set({ joinedTo: v })} />
      </FilterBar>

      <section className="surface overflow-hidden">
        <ListFrame query={q} isEmpty={q.data?.users.length === 0} emptyTitle="No users found" emptyText="No user matches these filters.">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead className="border-b border-line">
                <tr>
                  <th className="th">User</th>
                  <th className="th">Photo check</th>
                  <th className="th">Sign-up</th>
                  <th className="th">Last active</th>
                  <th className="th">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {q.data?.users.map((u) => (
                  <tr key={u._id} onClick={() => navigate(`/users/${u._id}`)} className="cursor-pointer transition hover:bg-white/[0.04]">
                    <td className="td">
                      <PersonCell
                        link
                        person={{
                          _id: u._id,
                          firstName: u.firstName,
                          lastName: u.lastName,
                          email: u.email,
                          profilePhoto: u.profilePhoto, // can be null
                          isDeleted: u.isDeleted,
                          isDeactivated: u.isDeactivated,
                        }}
                      />
                    </td>
                    <td className="td">
                      <VerificationBadge status={u.verificationStatus} />
                    </td>
                    <td className="td">{u.isOnboardingComplete ? <Badge tone="good">Complete</Badge> : <Badge>Not finished</Badge>}</td>
                    <td className="td whitespace-nowrap text-muted" title={u.lastActiveAt ?? undefined}>{timeAgo(u.lastActiveAt)}</td>
                    <td className="td whitespace-nowrap text-muted">{fmtDate(u.createdAt)}</td>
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
