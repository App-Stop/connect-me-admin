import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useFieldOptions } from '../../api/hooks'
import { useAuth } from '../../auth/AuthContext'
import { initials } from '../../lib/format'
import Icon, { type IconName } from '../Icon'

type NavItem = { to: string; label: string; icon: IconName; end?: boolean }
const groups: { title: string; items: NavItem[] }[] = [
  { title: 'Overview', items: [{ to: '/', label: 'Dashboard', icon: 'grid', end: true }] },
  {
    title: 'People',
    items: [
      { to: '/users', label: 'Users', icon: 'users' },
      { to: '/waitlist', label: 'Waitlist', icon: 'mail' },
    ],
  },
  {
    title: 'Activity',
    items: [
      { to: '/dates', label: 'Dates', icon: 'calendar' },
      { to: '/broadcasts', label: 'Broadcasts', icon: 'broadcast' },
      { to: '/subscriptions', label: 'Subscriptions', icon: 'card' },
    ],
  },
  {
    title: 'Moderation',
    items: [
      { to: '/reports', label: 'Reports', icon: 'flag' },
      { to: '/tickets', label: 'Support tickets', icon: 'lifebuoy' },
    ],
  },
  { title: 'Platform', items: [{ to: '/notifications', label: 'Notifications', icon: 'bell' }, { to: '/settings', label: 'Settings', icon: 'cog' }] },
]

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <Link to="/" onClick={onNavigate} className="flex items-center gap-3 px-6 pb-6 pt-7" aria-label="Connect Me admin home">
        <img src="/images/logo.png" alt="Connect Me" className="h-10 w-auto" />
      </Link>
      <span className="mx-6 mb-4 inline-flex w-fit rounded-full bg-accent/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#ff9a9a] ring-1 ring-accent/30">Admin</span>
      <nav className="flex-1 space-y-6 overflow-y-auto px-4 pb-6" aria-label="Main">
        {groups.map((g) => (
          <div key={g.title}>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted/50">{g.title}</p>
            <ul className="space-y-1">
              {g.items.map((it) => (
                <li key={it.to}>
                  <NavLink
                    to={it.to}
                    end={it.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `group relative flex items-center gap-3 rounded-full px-3.5 py-2.5 text-sm font-semibold transition ${
                        isActive ? 'bg-accent/15 text-snow shadow-[inset_0_0_0_1px_rgba(240,61,61,0.35)]' : 'text-muted hover:bg-white/[0.05] hover:text-snow'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon name={it.icon} className={`size-[18px] ${isActive ? 'text-accent' : ''}`} />
                        {it.label}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  )
}

function AccountMenu() {
  const { admin, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const name = admin?.fullName ?? 'Admin'
  const item = 'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-mist transition hover:bg-white/[0.07] hover:text-snow'

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-1.5 pr-4 transition hover:bg-white/[0.08]"
      >
        <span className="flex size-9 items-center justify-center rounded-full bg-brand-b text-[13px] font-bold text-snow">{initials(name)}</span>
        <span className="hidden text-left sm:block">
          <span className="block max-w-[160px] truncate text-[13px] font-semibold leading-tight text-snow">{name}</span>
          <span className="block max-w-[160px] truncate text-[11px] leading-tight text-muted/80">{admin?.email}</span>
        </span>
        <Icon name="chevron-down" className="size-4 text-muted" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-[calc(100%+8px)] z-50 w-60 animate-rise rounded-2xl border border-white/10 bg-[#171010] p-2 shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
          <button role="menuitem" className={item} onClick={() => { setOpen(false); navigate('/profile') }}>
            <Icon name="user" className="size-4" /> Profile
          </button>
          <button role="menuitem" className={item} onClick={() => { setOpen(false); navigate('/profile/password') }}>
            <Icon name="lock" className="size-4" /> Change password
          </button>
          <div className="my-1 h-px bg-white/10" />
          <button role="menuitem" className={`${item} !text-[#ff8a8a]`} onClick={() => void logout()}>
            <Icon name="logout" className="size-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  )
}

export default function AppShell() {
  const [drawer, setDrawer] = useState(false)
  const { pathname } = useLocation()

  // The lists of fixed choices are read one time after the login (chapter 13).
  useFieldOptions()

  useEffect(() => {
    window.scrollTo({ top: 0 })
    setDrawer(false)
  }, [pathname])

  return (
    <div className="min-h-screen lg:pl-[272px]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] border-r border-line bg-[#0d0707]/90 backdrop-blur lg:block">
        <Sidebar />
      </aside>

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 w-[288px] max-w-[85vw] animate-rise border-r border-line bg-[#0d0707]">
            <Sidebar onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between gap-4 border-b border-line bg-ink/75 px-4 backdrop-blur-md sm:px-8">
        <button
          type="button"
          onClick={() => setDrawer(true)}
          aria-label="Open menu"
          className="flex size-11 items-center justify-center rounded-full border border-white/15 bg-white/5 lg:hidden"
        >
          <Icon name="menu" />
        </button>
        <img src="/images/logo.png" alt="Connect Me" className="h-8 w-auto lg:hidden" />
        <div className="hidden lg:block" />
        <AccountMenu />
      </header>

      <main className="mx-auto w-full max-w-[1320px] px-4 py-8 sm:px-8 sm:py-10">
        <Outlet />
      </main>
    </div>
  )
}
