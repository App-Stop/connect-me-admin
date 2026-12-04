import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import type {
  AdminNotification,
  Audience,
  BroadcastCounts,
  BroadcastDetailT,
  BroadcastRow,
  DateCounts,
  DateDetailT,
  DateReport,
  DateRowT,
  FieldOptions,
  NotificationCounts,
  Overview,
  Pagination,
  Plan,
  ReportCounts,
  ReportStatus,
  Settings,
  SubscriptionCounts,
  SubscriptionDetail,
  SubscriptionRow,
  Ticket,
  TicketCounts,
  TicketStatus,
  UserDetailData,
  UserCounts,
  UserReport,
  UserRow,
  WaitlistCounts,
  WaitlistEntry,
} from './types'

export type Params = Record<string, string | undefined>

type Listed<K extends string, T, C> = { [P in K]: T[] } & { counts: C; pagination: Pagination }

function useList<T>(key: string, path: string, params: Params) {
  return useQuery({
    queryKey: [key, 'list', params],
    queryFn: async () => (await api.get<T>(path, params)).data,
    placeholderData: keepPreviousData,
  })
}

// ---------- Overview ----------
export const useOverview = () =>
  useQuery({ queryKey: ['overview'], queryFn: async () => (await api.get<Overview>('/admin/overview')).data })

// ---------- Field options (loaded once) ----------
export const useFieldOptions = () =>
  useQuery({
    queryKey: ['field-options'],
    queryFn: async () => (await api.get<FieldOptions>('/admin/field-options')).data,
    staleTime: Infinity,
  })

// ---------- Users ----------
export const useUsers = (p: Params) => useList<Listed<'users', UserRow, UserCounts>>('users', '/admin/users', p)

export const useUser = (id: string) =>
  useQuery({ queryKey: ['users', 'detail', id], queryFn: async () => (await api.get<UserDetailData>(`/admin/users/${id}`)).data })

export function useDeactivateUser(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (isDeactivated: boolean) => api.patch<UserDetailData>(`/admin/users/${id}/deactivate`, { isDeactivated }),
    onSuccess: (res) => {
      // The response carries the new user + activity: use it as-is (chapter 4).
      qc.setQueryData(['users', 'detail', id], res.data)
      qc.invalidateQueries({ queryKey: ['users', 'list'] })
      qc.invalidateQueries({ queryKey: ['overview'] })
    },
  })
}

// ---------- Dates ----------
export const useDates = (p: Params) => useList<Listed<'dates', DateRowT, DateCounts>>('dates', '/admin/dates', p)
export const useDate = (id: string) =>
  useQuery({ queryKey: ['dates', 'detail', id], queryFn: async () => (await api.get<{ date: DateDetailT }>(`/admin/dates/${id}`)).data.date })

// ---------- Broadcasts ----------
export const useBroadcasts = (p: Params) =>
  useList<Listed<'broadcasts', BroadcastRow, BroadcastCounts>>('broadcasts', '/admin/broadcasts', p)
export const useBroadcast = (id: string) =>
  useQuery({
    queryKey: ['broadcasts', 'detail', id],
    queryFn: async () => (await api.get<{ broadcast: BroadcastDetailT }>(`/admin/broadcasts/${id}`)).data.broadcast,
  })

// ---------- Subscriptions ----------
export const usePlans = () =>
  useQuery({ queryKey: ['plans'], queryFn: async () => (await api.get<{ plans: Plan[] }>('/admin/subscriptions/plans')).data.plans })
export const useSubscriptions = (p: Params) =>
  useList<Listed<'subscriptions', SubscriptionRow, SubscriptionCounts>>('subscriptions', '/admin/subscriptions', p)
export const useSubscription = (id: string) =>
  useQuery({
    queryKey: ['subscriptions', 'detail', id],
    queryFn: async () => (await api.get<{ subscription: SubscriptionDetail }>(`/admin/subscriptions/${id}`)).data.subscription,
  })

// ---------- Reports (user + date) ----------
export type ReportKind = 'user' | 'date'
const reportPath = (k: ReportKind) => (k === 'user' ? '/admin/reports' : '/admin/date-reports')

export const useUserReports = (p: Params, enabled: boolean) =>
  useQuery({
    queryKey: ['reports', 'user', 'list', p],
    queryFn: async () => (await api.get<Listed<'reports', UserReport, ReportCounts>>(reportPath('user'), p)).data,
    placeholderData: keepPreviousData,
    enabled,
  })
export const useDateReports = (p: Params, enabled: boolean) =>
  useQuery({
    queryKey: ['reports', 'date', 'list', p],
    queryFn: async () => (await api.get<Listed<'dateReports', DateReport, ReportCounts>>(reportPath('date'), p)).data,
    placeholderData: keepPreviousData,
    enabled,
  })

export const useUserReport = (id: string, enabled: boolean) =>
  useQuery({
    queryKey: ['reports', 'user', 'detail', id],
    queryFn: async () => (await api.get<{ report: UserReport }>(`/admin/reports/${id}`)).data.report,
    enabled,
  })
export const useDateReport = (id: string, enabled: boolean) =>
  useQuery({
    queryKey: ['reports', 'date', 'detail', id],
    queryFn: async () => (await api.get<{ dateReport: DateReport }>(`/admin/date-reports/${id}`)).data.dateReport,
    enabled,
  })

export function useUpdateReport(kind: ReportKind, id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (body: { status: Exclude<ReportStatus, 'open'>; resolutionNote?: string }) => {
      if (kind === 'user') return (await api.patch<{ report: UserReport }>(`/admin/reports/${id}`, body)).data.report
      return (await api.patch<{ dateReport: DateReport }>(`/admin/date-reports/${id}`, body)).data.dateReport
    },
    onSuccess: (report) => {
      qc.setQueryData(['reports', kind, 'detail', id], report)
      qc.invalidateQueries({ queryKey: ['reports', kind, 'list'] })
      qc.invalidateQueries({ queryKey: ['overview'] })
    },
    // A 409 means the report changed under us: reload it.
    onError: () => qc.invalidateQueries({ queryKey: ['reports', kind, 'detail', id] }),
  })
}

// ---------- Support tickets ----------
export const useTickets = (p: Params) => useList<Listed<'tickets', Ticket, TicketCounts>>('tickets', '/admin/support-tickets', p)
export const useTicket = (id: string) =>
  useQuery({
    queryKey: ['tickets', 'detail', id],
    queryFn: async () => (await api.get<{ ticket: Ticket }>(`/admin/support-tickets/${id}`)).data.ticket,
  })
export function useUpdateTicket(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (body: { status: TicketStatus; resolutionNote?: string }) =>
      (await api.patch<{ ticket: Ticket }>(`/admin/support-tickets/${id}`, body)).data.ticket,
    onSuccess: (ticket) => {
      qc.setQueryData(['tickets', 'detail', id], ticket)
      qc.invalidateQueries({ queryKey: ['tickets', 'list'] })
      qc.invalidateQueries({ queryKey: ['overview'] })
    },
    onError: () => qc.invalidateQueries({ queryKey: ['tickets', 'detail', id] }),
  })
}

// ---------- Notifications ----------
export const useNotifications = (p: Params) =>
  useList<Listed<'notifications', AdminNotification, NotificationCounts>>('notifications', '/admin/notifications', p)

export const useNotification = (id: string) =>
  useQuery({
    queryKey: ['notifications', 'detail', id],
    queryFn: async () => (await api.get<AdminNotification>(`/admin/notifications/${id}`)).data,
    // A message that is being sent turns `sent` after a few seconds: reload until it does.
    refetchInterval: (q) => (q.state.data?.status === 'processing' ? 3000 : false),
  })

export type NotificationInput = {
  audience?: Audience
  title?: string
  message?: string
  scheduledFor?: string
  timezone?: string
}

export function useNotificationActions() {
  const qc = useQueryClient()
  const done = (n?: AdminNotification) => {
    if (n) qc.setQueryData(['notifications', 'detail', n._id], n)
    qc.invalidateQueries({ queryKey: ['notifications', 'list'] })
  }
  return {
    create: useMutation({
      mutationFn: (body: NotificationInput) => api.post<AdminNotification>('/admin/notifications', body),
      onSuccess: (r) => done(r.data),
    }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: NotificationInput }) => api.patch<AdminNotification>(`/admin/notifications/${id}`, body),
      onSuccess: (r) => done(r.data),
      onError: (_e, v) => qc.invalidateQueries({ queryKey: ['notifications', 'detail', v.id] }),
    }),
    cancel: useMutation({
      mutationFn: (id: string) => api.post<AdminNotification>(`/admin/notifications/${id}/cancel`),
      onSuccess: (r) => done(r.data),
      onError: (_e, id) => qc.invalidateQueries({ queryKey: ['notifications', 'detail', id] }),
    }),
    retry: useMutation({
      mutationFn: (id: string) => api.post<AdminNotification>(`/admin/notifications/${id}/retry`),
      onSuccess: (r) => done(r.data),
      onError: (_e, id) => qc.invalidateQueries({ queryKey: ['notifications', 'detail', id] }),
    }),
    hide: useMutation({
      mutationFn: (ids: string[]) => api.post<{ requested: number; changed: number }>('/admin/notifications/hide', { ids }),
      onSuccess: () => {
        done()
        qc.invalidateQueries({ queryKey: ['notifications', 'detail'] })
      },
    }),
    unhide: useMutation({
      mutationFn: (ids: string[]) => api.post<{ requested: number; changed: number }>('/admin/notifications/unhide', { ids }),
      onSuccess: () => {
        done()
        qc.invalidateQueries({ queryKey: ['notifications', 'detail'] })
      },
    }),
  }
}

// ---------- Waitlist (read-only) ----------
export const useWaitlist = (p: Params) =>
  useList<Listed<'entries', WaitlistEntry, WaitlistCounts>>('waitlist', '/admin/waitlist', p)

// ---------- Settings ----------
export const useSettings = () =>
  useQuery({ queryKey: ['settings'], queryFn: async () => (await api.get<Settings>('/admin/settings')).data })

export function useUpdateSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Partial<Omit<Settings, 'updatedAt'>>) => api.patch<Settings>('/admin/settings', body),
    onSuccess: (r) => qc.setQueryData(['settings'], r.data),
  })
}
