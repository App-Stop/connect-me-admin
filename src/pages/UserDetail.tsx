import { useState, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { useDeactivateUser, useUser } from '../api/hooks'
import { asApiError } from '../api/client'
import type { Activity, FileObj, SubscriptionCore, SubscriptionEvent, UserDetail as UserT } from '../api/types'
import { BroadcastCard, DateCard, fromDateReport, fromUserReport, ProgressiveList, ReportCard, StatusBadge, TicketCard } from '../components/shared/Cards'
import { StateBadges, VerificationBadge } from '../components/shared/People'
import { SubscriptionEvents } from '../components/shared/SubscriptionEvents'
import { Avatar, Badge, Button, Card, Detail, DetailGrid, Notice, PageHeader } from '../components/ui/basic'
import { Boundary, errorMessage, useToast } from '../components/ui/feedback'
import { ConfirmDialog } from '../components/ui/Modal'
import { fmtDate, fmtDateTime, personName, placeLine } from '../lib/format'
import { intentionLabel, intentionTone } from '../lib/status'

type TabKey = 'profile' | 'subscription' | 'dates' | 'broadcasts' | 'reports' | 'tickets'

function reportsTotal(a: Activity) {
  const r = a.reports
  return r.userReports.filed.total + r.userReports.against.total + r.dateReports.filed.total + r.dateReports.against.total
}

// ---------- Photos: avatar first (with the badge), then the gallery ----------
function PhotoTile({ file, label, badge }: { file: FileObj; label: string; badge?: ReactNode }) {
  return (
    <a href={file.location} target="_blank" rel="noreferrer" className="group relative block aspect-[3/4] overflow-hidden rounded-2xl bg-card ring-1 ring-white/10">
      <img src={file.location} alt={label} loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" />
      <span className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-1.5 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-3 pt-10">
        <span className="text-xs font-semibold text-snow">{label}</span>
        {badge && <span className="rounded-full bg-black/60">{badge}</span>}
      </span>
    </a>
  )
}

function Photos({ user }: { user: UserT }) {
  const avatar = user.profilePhoto // can be null
  const gallery = user.photos ?? []
  if (!avatar && gallery.length === 0) return <p className="text-sm text-muted/80">This user has no photos.</p>
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
      {avatar && (
        <PhotoTile
          file={avatar}
          label="Avatar"
          badge={
            // Only the avatar has a verification. It shows the badge.
            avatar.verification ? <VerificationBadge status={avatar.verification.status} /> : undefined
          }
        />
      )}
      {gallery.map((p, i) => (
        <PhotoTile key={p._id} file={p} label={`Gallery ${i + 1}`} />
      ))}
    </div>
  )
}

// ---------- Profile tab ----------
function ProfileTab({ user }: { user: UserT }) {
  const verifiedAt = user.profilePhoto?.verification?.verifiedAt
  return (
    <div className="space-y-6">
      <Card title="Photos" action={<span className="text-xs text-muted/70">{(user.profilePhoto ? 1 : 0) + user.photos.length} of 7</span>}>
        <Photos user={user} />
      </Card>

      <Card title="About">
        <DetailGrid>
          <Detail label="Bio" wide>{user.bio ? <span className="whitespace-pre-wrap font-normal leading-6 text-mist">{user.bio}</span> : <span className="text-muted/70">No bio</span>}</Detail>
          <Detail label="Date of birth">{fmtDate(user.dob)}</Detail>
          <Detail label="Age">{user.age ?? '—'}</Detail>
          <Detail label="Gender">
            {user.gender ? <span className="capitalize">{user.gender}</span> : '—'}
            <span className="ml-2 text-xs font-normal text-muted/70">{user.showGenderOnProfile ? 'visible to others' : 'hidden from others'}</span>
          </Detail>
          <Detail label="Hobbies" wide>
            {user.hobbies?.length ? (
              <span className="flex flex-wrap gap-2">
                {user.hobbies.map((h) => (
                  <Badge key={h}>{h}</Badge>
                ))}
              </span>
            ) : (
              <span className="text-muted/70">None</span>
            )}
          </Detail>
        </DetailGrid>
      </Card>

      <Card title="Dating preferences">
        <DetailGrid>
          <Detail label="Intention">{user.intention ? <Badge tone={intentionTone(user.intention)}>{intentionLabel(user.intention)}</Badge> : '—'}</Detail>
          <Detail label="Hookup consent">{user.hookupConsent ? <Badge tone="hookup">Given</Badge> : <Badge>Not given</Badge>}</Detail>
          <Detail label="Interested in"><span className="capitalize">{user.interestedIn ?? '—'}</span></Detail>
          <Detail label="Age range">{user.minAgePreference != null && user.maxAgePreference != null ? `${user.minAgePreference} – ${user.maxAgePreference}` : '—'}</Detail>
          <Detail label="Distance">{user.distancePreference != null ? `${user.distancePreference} ${user.distanceUnit ?? ''}` : '—'}</Detail>
        </DetailGrid>
      </Card>

      <Card title="Account">
        <DetailGrid>
          <Detail label="Photo check">
            <span className="flex flex-wrap items-center gap-2">
              <VerificationBadge status={user.verificationStatus} />
              {verifiedAt && <span className="text-xs font-normal text-muted/80">on {fmtDateTime(verifiedAt)}</span>}
            </span>
          </Detail>
          <Detail label="Waitlist member">{user.isWaitlistMember ? <Badge tone="info">Waitlist member</Badge> : 'No'}</Detail>
          <Detail label="Sign-up">{user.isOnboardingComplete ? `Complete · ${fmtDateTime(user.onboardingCompletedAt)}` : 'Not finished'}</Detail>
          <Detail label="Last active">{fmtDateTime(user.lastActiveAt)}</Detail>
          <Detail label="Joined">{fmtDateTime(user.createdAt)}</Detail>
          <Detail label="Updated">{fmtDateTime(user.updatedAt)}</Detail>
          <Detail label="Identifier"><span className="font-mono text-xs">{user._id}</span></Detail>
        </DetailGrid>
      </Card>

      <Card title="Location">
        {user.location ? (
          <DetailGrid>
            <Detail label="Address" wide>{placeLine(user.location)}</Detail>
            {user.location.geoLocation?.coordinates && (
              // The order is longitude, latitude.
              <Detail label="Coordinates (lat, lng)">
                <span className="font-mono text-xs">
                  {user.location.geoLocation.coordinates[1]}, {user.location.geoLocation.coordinates[0]}
                </span>
              </Detail>
            )}
          </DetailGrid>
        ) : (
          <p className="text-sm text-muted/80">No saved location.</p>
        )}
      </Card>
    </div>
  )
}

// ---------- Subscription tab ----------
function SubscriptionTab({ latest, events }: { latest: SubscriptionCore | null; events: { total: number; items: SubscriptionEvent[] } }) {
  return (
    <div className="space-y-6">
      <Card title="Latest subscription">
        {latest ? (
          <DetailGrid>
            <Detail label="Access now">
              {/* "Premium" comes from hasAccess, never from status alone. */}
              {latest.hasAccess ? <Badge tone="good">Premium</Badge> : <Badge>No access</Badge>}
            </Detail>
            <Detail label="Status"><StatusBadge kind="subscription" status={latest.status} /></Detail>
            <Detail label="Plan"><span className="capitalize">{latest.planKey}</span></Detail>
            <Detail label="Store"><span className="capitalize">{latest.platform}</span></Detail>
            <Detail label="Period start">{fmtDateTime(latest.currentPeriodStart)}</Detail>
            <Detail label="Period end">{fmtDateTime(latest.currentPeriodEnd)}</Detail>
            <Detail label="Renewal">{latest.autoRenewStatus ? 'On' : 'Off'}</Detail>
            <Detail label="Ends at period end">{latest.cancelAtPeriodEnd ? 'Yes, will not renew' : 'No'}</Detail>
            <Detail label="First purchase">{fmtDateTime(latest.createdAt)}</Detail>
          </DetailGrid>
        ) : (
          <p className="text-sm text-muted/80">This user never had a subscription.</p>
        )}
      </Card>
      {/* A user can have events and no `latest`: show the events anyway. */}
      <Card title={`Events (${events.total})`}>
        <SubscriptionEvents events={events.items} />
      </Card>
    </div>
  )
}

// ---------- Reports tab ----------
function ReportsTab({ a }: { a: Activity }) {
  const r = a.reports
  const section = (title: string, user: ReturnType<typeof fromUserReport>[], date: ReturnType<typeof fromDateReport>[]) => (
    <Card title={`${title} (${user.length + date.length})`}>
      <div className="space-y-6">
        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted/70">User reports ({user.length})</h3>
          <ProgressiveList items={user} empty="None." render={(x) => <ReportCard key={x.id} report={x} />} />
        </div>
        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted/70">Date reports ({date.length})</h3>
          <ProgressiveList items={date} empty="None." render={(x) => <ReportCard key={x.id} report={x} />} />
        </div>
      </div>
    </Card>
  )
  return (
    <div className="space-y-6">
      {section('Reports by this user', r.userReports.filed.items.map(fromUserReport), r.dateReports.filed.items.map(fromDateReport))}
      {section('Reports about this user', r.userReports.against.items.map(fromUserReport), r.dateReports.against.items.map(fromDateReport))}
    </div>
  )
}

// ---------- Page ----------
export default function UserDetail() {
  const { id = '' } = useParams()
  const q = useUser(id)
  const [tab, setTab] = useState<TabKey>('profile')

  return (
    <Boundary query={q} backTo={{ to: '/users', label: 'Back to users' }}>
      {({ user, activity }) => {
        const name = personName(user)
        const tabs: { key: TabKey; label: string; count?: number }[] = [
          { key: 'profile', label: 'Profile' },
          { key: 'subscription', label: 'Subscription', count: activity.subscription.events.total },
          { key: 'dates', label: 'Dates', count: activity.dates.total },
          { key: 'broadcasts', label: 'Broadcasts', count: activity.broadcasts.total },
          { key: 'reports', label: 'Reports', count: reportsTotal(activity) },
          { key: 'tickets', label: 'Support tickets', count: activity.tickets.total },
        ]
        return (
          <>
            <PageHeader
              back={{ to: '/users', label: 'Users' }}
              title={
                <span className="flex flex-wrap items-center gap-4">
                  <Avatar src={user.profilePhoto?.location} name={name} size={64} />
                  <span>
                    <span className="flex flex-wrap items-center gap-3">
                      {name}
                      <span className="flex items-center gap-2 text-base">
                        <StateBadges person={user} />
                        {user.isWaitlistMember && <Badge tone="info">Waitlist member</Badge>}
                      </span>
                    </span>
                    <span className="mt-1 block text-sm font-medium text-muted">{user.email}</span>
                  </span>
                </span>
              }
              actions={!user.isDeleted && <DeactivateButton id={user._id} name={name} deactivated={user.isDeactivated} />}
            />

            {user.isDeleted && (
              <Notice tone="warn" className="mb-6">
                This user deleted the account. An admin cannot undo this. The details show the data that the backend kept.
              </Notice>
            )}
            {user.isDeactivated && !user.isDeleted && (
              <Notice tone="warn" className="mb-6">
                An admin deactivated this user. The user is signed out and every call of the user is refused until you reactivate the account.
              </Notice>
            )}

            <div role="tablist" className="-mx-1 mb-6 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line px-1">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  role="tab"
                  type="button"
                  aria-selected={tab === t.key}
                  onClick={() => setTab(t.key)}
                  className={`relative shrink-0 px-4 py-3 text-sm font-semibold transition ${tab === t.key ? 'text-snow after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-accent' : 'text-muted hover:text-snow'}`}
                >
                  {t.label}
                  {t.count !== undefined && <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 text-[11px] tabular-nums text-muted">{t.count}</span>}
                </button>
              ))}
            </div>

            <div className="animate-rise" key={tab}>
              {tab === 'profile' && <ProfileTab user={user} />}
              {tab === 'subscription' && <SubscriptionTab latest={activity.subscription.latest} events={activity.subscription.events} />}
              {tab === 'dates' && (
                <ProgressiveList items={activity.dates.items} empty="This user has no dates." render={(d) => <DateCard key={d._id} date={d} perspectiveUserId={user._id} />} />
              )}
              {tab === 'broadcasts' && (
                <ProgressiveList items={activity.broadcasts.items} empty="This user started no broadcasts." render={(b) => <BroadcastCard key={b._id} broadcast={b} />} />
              )}
              {tab === 'reports' && <ReportsTab a={activity} />}
              {tab === 'tickets' && (
                <ProgressiveList items={activity.tickets.items} empty="This user sent no support tickets." render={(t) => <TicketCard key={t._id} ticket={t} />} />
              )}
            </div>
          </>
        )
      }}
    </Boundary>
  )
}

function DeactivateButton({ id, name, deactivated }: { id: string; name: string; deactivated: boolean }) {
  const [open, setOpen] = useState(false)
  const m = useDeactivateUser(id)
  const toast = useToast()

  function run() {
    // Send the new value on purpose: `{}` would deactivate.
    m.mutate(!deactivated, {
      onSuccess: (res) => {
        toast.success(res.message || (deactivated ? 'User reactivated successfully' : 'User deactivated successfully'))
        setOpen(false)
      },
      onError: (e) => {
        toast.error(errorMessage(asApiError(e)))
        setOpen(false)
      },
    })
  }

  return (
    <>
      <Button variant={deactivated ? 'primary' : 'danger'} icon={deactivated ? 'check' : 'lock'} onClick={() => setOpen(true)}>
        {deactivated ? 'Reactivate' : 'Deactivate'}
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        busy={m.isPending}
        tone={deactivated ? 'primary' : 'danger'}
        confirmLabel={deactivated ? 'Reactivate user' : 'Deactivate user'}
        title={deactivated ? `Reactivate ${name}?` : `Deactivate ${name}?`}
        onConfirm={run}
      >
        {deactivated ? (
          <p>The user can sign in again. The old sessions do not come back.</p>
        ) : (
          <div className="space-y-3">
            <p>This signs the user out on all devices at once.</p>
            <p>The user can still sign in, but every later call is refused with “Your account has been deactivated by admin” until you reactivate the account. The data of the user stays.</p>
          </div>
        )}
      </ConfirmDialog>
    </>
  )
}
