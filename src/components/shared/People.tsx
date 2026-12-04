import { Link } from 'react-router-dom'
import type { Person } from '../../api/types'
import { personName } from '../../lib/format'
import { statusLabel, statusTone } from '../../lib/status'
import { Avatar, Badge } from '../ui/basic'

/** The two chapters use two names for the same flag. */
export const isPersonDeactivated = (p: Pick<Person, 'isDeactivated' | 'isDeactivatedByAdmin'>) => !!(p.isDeactivated ?? p.isDeactivatedByAdmin)

export function StateBadges({ person }: { person: Pick<Person, 'isDeleted' | 'isDeactivated' | 'isDeactivatedByAdmin'> }) {
  return (
    <>
      {person.isDeleted && <Badge tone="bad">Deleted</Badge>}
      {isPersonDeactivated(person) && <Badge tone="warn">Deactivated</Badge>}
    </>
  )
}

/** Avatar + name + email. `link` makes the name open the user. Do not use it inside another link. */
export function PersonCell({ person, link = false, size = 40, showEmail = true }: { person: Person; link?: boolean; size?: number; showEmail?: boolean }) {
  const name = personName(person)
  // A deleted person can have empty fields: check each one.
  const photo = person.profilePhoto?.location ?? null
  const label = (
    <span className={`truncate text-sm font-semibold ${person.isDeleted ? 'text-muted' : 'text-snow'}`}>{name}</span>
  )
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar src={photo} name={name} size={size} />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {link ? (
            <Link to={`/users/${person._id}`} className="min-w-0 hover:underline" onClick={(e) => e.stopPropagation()}>
              {label}
            </Link>
          ) : (
            label
          )}
          <StateBadges person={person} />
        </div>
        {showEmail && person.email && <p className="truncate text-xs text-muted/80">{person.email}</p>}
      </div>
    </div>
  )
}

/** Small stacked avatars for two people. */
export function PairAvatars({ a, b }: { a: Person; b: Person }) {
  return (
    <div className="flex shrink-0 -space-x-3">
      <span className="rounded-full ring-2 ring-[#130d0d]">
        <Avatar src={a.profilePhoto?.location} name={personName(a)} size={38} />
      </span>
      <span className="rounded-full ring-2 ring-[#130d0d]">
        <Avatar src={b.profilePhoto?.location} name={personName(b)} size={38} />
      </span>
    </div>
  )
}

export function VerificationBadge({ status }: { status: string }) {
  return <Badge tone={statusTone('verification', status)}>{statusLabel(status)}</Badge>
}
