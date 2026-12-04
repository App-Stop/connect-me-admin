// Types for the admin API. They follow the backend guide chapter by chapter.

export type Admin = { id: string; fullName: string; email: string }

export type FileObj = {
  _id: string
  filename?: string
  location: string
  mimetype?: string
  size?: number
  purpose?: string
  createdAt?: string
  updatedAt?: string
  verification?: { status: VerificationStatus; verifiedAt: string | null }
}

export type VerificationStatus = 'unverified' | 'verified' | 'failed'

/** A person inside a row. Deactivated flag has two names depending on the resource. */
export type Person = {
  _id: string
  firstName: string | null
  lastName: string | null
  email: string | null
  profilePhoto: Pick<FileObj, '_id' | 'location'> | FileObj | null
  isDeleted: boolean
  isDeactivated?: boolean
  isDeactivatedByAdmin?: boolean
  createdAt?: string
}

export type Place = {
  _id?: string
  locationType?: string
  name: string | null
  externalPlaceId?: string | null
  rating?: number | null
  geoLocation?: { type: 'Point'; coordinates: [number, number] } | null
  street: string | null
  city: string | null
  state: string | null
  postalCode: string | null
  country: string | null
  createdAt?: string
  updatedAt?: string
}

export type AdminRef = { _id: string; fullName: string }

export type Pagination = { page: number; limit: number; total: number; totalPages: number }

// ---------- Users ----------
export type UserRow = {
  _id: string
  firstName: string | null
  lastName: string | null
  email: string | null
  profilePhoto: FileObj | null
  verificationStatus: VerificationStatus
  isOnboardingComplete: boolean
  isDeactivated: boolean
  isDeleted: boolean
  lastActiveAt: string | null
  createdAt: string
}
export type UserCounts = { all: number; active: number; deactivated: number; deleted: number }
export type UserListData = { users: UserRow[]; counts: UserCounts; pagination: Pagination }

export type UserDetail = {
  _id: string
  firstName: string | null
  lastName: string | null
  email: string | null
  bio: string | null
  dob: string | null
  age: number | null
  gender: 'male' | 'female' | null
  showGenderOnProfile: boolean
  interestedIn: 'male' | 'female' | null
  minAgePreference: number | null
  maxAgePreference: number | null
  distancePreference: number | null
  distanceUnit: 'mi' | 'km' | null
  intention: 'casual_dating' | 'serious_dating' | 'hookup' | null
  hookupConsent: boolean
  hobbies: string[]
  profilePhoto: FileObj | null
  photos: FileObj[]
  verificationStatus: VerificationStatus
  isVerified: boolean
  isWaitlistMember?: boolean
  location: Place | null
  lastActiveAt: string | null
  isOnboardingComplete: boolean
  onboardingCompletedAt: string | null
  isDeactivated: boolean
  isDeleted: boolean
  createdAt: string
  updatedAt: string
}

export type ListOf<T> = { total: number; items: T[] }

// ---------- Subscriptions ----------
export type SubscriptionStatus = 'active' | 'cancelled' | 'in_grace_period' | 'on_hold' | 'paused' | 'expired' | 'pending'
export type Store = 'apple' | 'google'

export type SubscriptionEvent = {
  _id: string
  eventType: string
  source: 'webhook' | 'verify' | 'restore' | 'system' | string
  platform: Store | null
  success: boolean | null
  errorMessage: string | null
  status: string | null
  currentPeriodStart: string | null
  currentPeriodEnd: string | null
  createdAt: string
}

export type SubscriptionCore = {
  planKey: string
  platform: Store
  status: SubscriptionStatus
  hasAccess: boolean
  currentPeriodStart: string | null
  currentPeriodEnd: string | null
  autoRenewStatus: boolean
  cancelAtPeriodEnd: boolean
  createdAt: string
  updatedAt: string
}
export type SubscriptionRow = SubscriptionCore & { _id: string; user: Person }
export type SubscriptionDetail = SubscriptionRow & { events: ListOf<SubscriptionEvent> }
export type SubscriptionCounts = Record<SubscriptionStatus, number>

export type Plan = {
  _id: string
  key: string
  label: string
  durationDays: number
  displayPrice: number
  currency: string
  isActive: boolean
  sortOrder: number
  details: string[]
  providerIds: { provider: Store; productId: string }[]
  createdAt: string
  updatedAt: string
}

// ---------- Dates ----------
export type DateStatus = 'pending' | 'active' | 'completed' | 'cancelled' | 'expired'
export type DateRowT = {
  _id: string
  requester: Person
  recipient: Person
  venueLocation: Place | null
  status: DateStatus
  scheduledAt: string
  reportCount: number
  createdAt: string
}
export type DateDetailT = DateRowT & {
  request: { _id: string; type: string; source: 'direct' | 'broadcast'; status: string; createdAt: string; respondedAt: string | null } | null
  participantProgress: Record<'requester' | 'recipient', { enrouteAt: string | null; arrivedAt: string | null; completedAt: string | null }>
  cancellation: { cancelledBy: string; cancelledAt: string; reason: string; description: string | null } | null
  reports: { _id: string; reporterId: string; reportedUserId: string; reportReason: string; description: string; reportedAt: string }[]
  updatedAt: string
}
export type DateCounts = Record<DateStatus, number>

// ---------- Broadcasts ----------
export type BroadcastStatus = 'active' | 'ended' | 'expired'
export type BroadcastRow = {
  _id: string
  user: Person
  location: Place | null
  radiusMi: number
  scheduledAt: string | null
  venueLocation: Place | null
  message: string
  preference: 'all' | 'casual_dating' | 'serious_dating' | 'hookup'
  audience: 'everyone' | 'connections_only' | 'dates_only'
  status: BroadcastStatus
  expiresAt: string
  endedAt: string | null
  reach: { sent: number; interested: number; accepted: number }
  createdAt: string
}
export type BroadcastDetailT = BroadcastRow & {
  date: DateRowT | null
  recipients: ListOf<{
    user: Person
    status: 'requested' | 'accepted' | 'rejected' | 'cancelled' | 'expired'
    sentAt: string
    respondedAt: string | null
    cancelledAt: string | null
  }>
}
export type BroadcastCounts = Record<BroadcastStatus, number>

// ---------- Reports ----------
export type ReportStatus = 'open' | 'under_review' | 'resolved' | 'dismissed'
export type ReportCounts = Record<ReportStatus, number>

export type UserReport = {
  _id: string
  reportedBy: Person
  reportedUser: Person
  reason: string
  description: string
  status: ReportStatus
  resolutionNote: string | null
  resolvedBy: AdminRef | null
  resolvedAt: string | null
  createdAt: string
  updatedAt: string
}
export type DateReport = {
  _id: string
  date: { _id: string; status: DateStatus; scheduledAt: string; venueLocation: Place | null; createdAt?: string } | null
  reporter: Person
  reportedUser: Person
  reportReason: string
  description: string
  status: ReportStatus
  resolutionNote: string | null
  resolvedBy: AdminRef | null
  resolvedAt: string | null
  reportedAt: string
}

// ---------- Support tickets ----------
export type TicketStatus = 'open' | 'in_progress' | 'resolved'
export type Ticket = {
  _id: string
  user: Person
  subject: string
  description: string
  status: TicketStatus
  resolutionNote: string | null
  resolvedAt: string | null
  resolvedBy: AdminRef | null
  createdAt: string
  updatedAt: string
}
export type TicketCounts = Record<TicketStatus, number>

// ---------- Activity ----------
export type Activity = {
  subscription: { latest: SubscriptionCore | null; events: ListOf<SubscriptionEvent> }
  dates: ListOf<DateDetailT>
  broadcasts: ListOf<BroadcastRow>
  reports: {
    userReports: { filed: ListOf<UserReport>; against: ListOf<UserReport> }
    dateReports: { filed: ListOf<DateReport>; against: ListOf<DateReport> }
  }
  tickets: ListOf<Ticket>
}
export type UserDetailData = { user: UserDetail; activity: Activity }

// ---------- Notifications ----------
export type NotificationStatus = 'scheduled' | 'processing' | 'sent' | 'failed' | 'cancelled'
export type Audience = 'all' | 'premium' | 'free'
export type AdminNotification = {
  _id: string
  audience: Audience
  title: string
  message: string
  status: NotificationStatus
  scheduledFor: string
  timezone: string | null
  sentAt: string | null
  createdBy: AdminRef
  recipients: number
  notificationsCreated: number
  pushSuccessCount: number
  pushFailureCount: number
  isHidden: boolean
  hiddenAt: string | null
  createdAt: string
  updatedAt: string
  // details only
  attempts?: number
  lastError?: string | null
  startedAt?: string | null
  cancelledAt?: string | null
  readCount?: number
}
export type NotificationCounts = Record<NotificationStatus, number>

// ---------- Settings ----------
export type Settings = {
  broadcastDurationMinutes: number
  requestExpiryHours: number
  requestCooldownMinutes: number
  suggestChangeLimit: number
  dateEnRouteLeadTimeMinutes: number
  dateExpiryGraceHours: number
  dateMinGapMinutes: number
  messageEditWindowMinutes: number
  profileViewNotifyCooldownHours: number
  usageLimitsEnabled: boolean
  freeRequestsPerDay: number
  freeDatePlansPerWeek: number
  freeProfileOptimizationsPerMonth: number
  freeBroadcastsPerDay: number
  premiumBroadcastsPerDay: number
  freeAiWritingPerDay: number
  waitlistOpen: boolean
  waitlistRequestsPerDay: number
  waitlistDatePlansPerWeek: number
  waitlistBroadcastsPerDay: number
  updatedAt: string
}

// ---------- Waitlist ----------
export type WaitlistEntry = {
  _id: string
  email: string
  city: string
  createdAt: string
  claimedAt: string | null
  user: { _id: string; firstName: string | null; lastName: string | null; email: string | null; isDeleted: boolean } | null
}
export type WaitlistCounts = { total: number; signedUp: number; waiting: number }

// ---------- Overview ----------
type Counts<K extends string> = Record<K, number>
export type Overview = {
  users: { total: number; deactivated: number; deleted: number; new: Counts<'last24Hours' | 'last7Days' | 'last30Days'> }
  dates: { total: number } & DateCounts
  accountDeletions: { total: number; last7Days: number; last30Days: number }
  userReports: { total: number } & ReportCounts
  dateReports: { total: number } & ReportCounts
  supportTickets: { total: number } & TicketCounts
  subscriptions: {
    premium: number
    total: number
    premiumByPlan: Record<string, number>
    premiumByPlatform: Record<string, number>
    revenue: {
      basis: string
      currency: string
      monthlyRecurring: number
      annualRecurring: number
      byPlan: Record<string, { subscribers: number; monthlyRecurring: number }>
    }
  } & SubscriptionCounts
  broadcasts: { total: number; started: Counts<'last24Hours' | 'last7Days' | 'last30Days'> } & BroadcastCounts
  waitlist?: { total: number; signedUp: number; waiting: number; new: Counts<'last24Hours' | 'last7Days' | 'last30Days'> }
}

export type FieldOptions = {
  accountDeletionReasons: string[]
  userReportReasons: string[]
  dateReportReasons: string[]
  dateCancelReasons: string[]
  pendingDatePlanCancelReasons: string[]
  hobbies: string[]
}
