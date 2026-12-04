import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import AppShell from './components/layout/AppShell'
import { ErrorState, Loading } from './components/ui/feedback'
import { Button, LinkButton } from './components/ui/basic'
import ForgotPassword from './pages/auth/ForgotPassword'
import Login from './pages/auth/Login'
import ResetPassword from './pages/auth/ResetPassword'
import VerifyCode from './pages/auth/VerifyCode'
import { BroadcastDetail, Broadcasts } from './pages/Broadcasts'
import { DateDetail, Dates } from './pages/Dates'
import { NotificationDetail, NotificationNew, Notifications } from './pages/Notifications'
import Overview from './pages/Overview'
import { ChangePassword, Profile } from './pages/Profile'
import { ReportDetail, Reports } from './pages/Reports'
import Settings from './pages/Settings'
import { PlansPage, SubscriptionDetail, Subscriptions } from './pages/Subscriptions'
import { TicketDetail, Tickets } from './pages/Tickets'
import UserDetail from './pages/UserDetail'
import Users from './pages/Users'
import Waitlist from './pages/Waitlist'

function RequireAuth() {
  const { status, retry } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <Loading label="Checking your session…" className="min-h-screen" />
  if (status === 'offline') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div>
          <ErrorState error={new Error('No connection. Your session is kept: try again.')} />
          <div className="flex justify-center">
            <Button variant="secondary" icon="refresh" onClick={retry}>
              Try again
            </Button>
          </div>
        </div>
      </div>
    )
  }
  if (status === 'anon') {
    const from = location.pathname + location.search
    return <Navigate to="/login" replace state={from === '/' ? undefined : { from }} />
  }
  return <Outlet />
}

function NotFound() {
  return (
    <div className="flex flex-col items-center gap-4 py-24 text-center">
      <p className="text-gradient-brand text-7xl font-[800]">404</p>
      <p className="text-muted">This page does not exist.</p>
      <LinkButton to="/" variant="primary">
        Back to the dashboard
      </LinkButton>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/verify-code" element={<VerifyCode />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route index element={<Overview />} />
          <Route path="users" element={<Users />} />
          <Route path="users/:id" element={<UserDetail />} />
          <Route path="waitlist" element={<Waitlist />} />
          <Route path="dates" element={<Dates />} />
          <Route path="dates/:id" element={<DateDetail />} />
          <Route path="broadcasts" element={<Broadcasts />} />
          <Route path="broadcasts/:id" element={<BroadcastDetail />} />
          <Route path="subscriptions" element={<Subscriptions />} />
          <Route path="subscriptions/plans" element={<PlansPage />} />
          <Route path="subscriptions/:id" element={<SubscriptionDetail />} />
          <Route path="reports" element={<Navigate to="/reports/user" replace />} />
          <Route path="reports/:kind" element={<Reports />} />
          <Route path="reports/:kind/:id" element={<ReportDetail />} />
          <Route path="tickets" element={<Tickets />} />
          <Route path="tickets/:id" element={<TicketDetail />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="notifications/new" element={<NotificationNew />} />
          <Route path="notifications/:id" element={<NotificationDetail />} />
          <Route path="settings" element={<Settings />} />
          <Route path="profile" element={<Profile />} />
          <Route path="profile/password" element={<ChangePassword />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  )
}
