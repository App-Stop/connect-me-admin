import type { SubscriptionEvent } from '../../api/types'
import { fmtDateTime, humanize } from '../../lib/format'
import { Badge } from '../ui/basic'
import { ProgressiveList } from './Cards'

// Short labels for the known event types. The backend can add new ones: an unknown type shows as text.
const LABELS: Record<string, string> = {
  VERIFY_SUCCEEDED: 'Purchase check worked',
  VERIFY_FAILED: 'Purchase check failed',
  RESTORE_SUCCEEDED: 'Restore worked',
  RESTORE_FAILED: 'Restore failed',
  SUBSCRIBED: 'Apple: new subscription',
  DID_RENEW: 'Apple: renewed',
  DID_FAIL_TO_RENEW: 'Apple: renewal failed',
  EXPIRED: 'Apple: ended',
  GRACE_PERIOD_EXPIRED: 'Apple: grace period ended',
  DID_CHANGE_RENEWAL_STATUS: 'Apple: renewal turned on or off',
  DID_CHANGE_RENEWAL_PREF: 'Apple: plan changed for next period',
  REFUND: 'Apple: refunded',
  REVOKE: 'Apple: taken back',
  GOOGLE_PURCHASED: 'Google: new purchase',
  GOOGLE_RENEWED: 'Google: renewed',
  GOOGLE_CANCELLED: 'Google: renewal turned off',
  GOOGLE_EXPIRED: 'Google: ended',
  GOOGLE_ON_HOLD: 'Google: on hold',
  GOOGLE_IN_GRACE_PERIOD: 'Google: grace period started',
  GOOGLE_RECOVERED: 'Google: payment problem ended',
  GOOGLE_RESTARTED: 'Google: restarted',
  GOOGLE_PAUSED: 'Google: paused',
  GOOGLE_PAUSE_SCHEDULE_CHANGED: 'Google: pause changed',
  GOOGLE_PRICE_CHANGE_CONFIRMED: 'Google: price change agreed',
  GOOGLE_DEFERRED: 'Google: renewal moved',
  GOOGLE_REVOKED: 'Google: taken back',
  SUBSCRIPTION_CLAIMED_FROM_ENDED_OWNER: 'Moved from an ended account',
  SUBSCRIPTION_RELEASED_ON_ACCOUNT_DELETION: 'Released on account deletion',
}

const SOURCES: Record<string, string> = {
  webhook: 'Store message',
  verify: 'App check',
  restore: 'App restore',
  system: 'Backend',
}

function EventItem({ e }: { e: SubscriptionEvent }) {
  return (
    <li className="relative rounded-2xl border border-line bg-raised/50 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-snow">{LABELS[e.eventType] ?? humanize(e.eventType)}</p>
          <p className="mt-0.5 font-mono text-[11px] text-muted/70">{e.eventType}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{SOURCES[e.source] ?? humanize(e.source)}</Badge>
          {e.platform && <Badge tone="info" className="capitalize">{e.platform}</Badge>}
          {/* success is null for a store message: show nothing, no error. */}
          {e.success === true && <Badge tone="good">Success</Badge>}
          {e.success === false && <Badge tone="bad">Failed</Badge>}
        </div>
      </div>
      {e.errorMessage && <p className="mt-2 text-sm text-[#ff9a9a]">{e.errorMessage}</p>}
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted/80">
        <span>{fmtDateTime(e.createdAt)}</span>
        {e.status && <span>Status: {humanize(e.status)}</span>}
        {e.currentPeriodStart && <span>From {fmtDateTime(e.currentPeriodStart)}</span>}
        {e.currentPeriodEnd && <span>To {fmtDateTime(e.currentPeriodEnd)}</span>}
      </div>
    </li>
  )
}

/** The log of one subscription. The newest event is first. */
export function SubscriptionEvents({ events }: { events: SubscriptionEvent[] }) {
  return (
    <ProgressiveList
      items={events}
      step={20}
      empty="No events."
      render={(e) => (
        <ul key={e._id} className="contents">
          <EventItem e={e} />
        </ul>
      )}
    />
  )
}
