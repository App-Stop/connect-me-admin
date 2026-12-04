import { Link } from 'react-router-dom'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { initials } from '../../lib/format'
import Icon, { type IconName } from '../Icon'

// ---------- Button ----------
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  size?: 'sm' | 'md'
  loading?: boolean
  icon?: IconName
}

const variants = {
  primary: 'bg-brand-b text-snow hover:brightness-110 hover:shadow-glow',
  secondary: 'border border-white/15 bg-white/[0.04] text-snow hover:bg-white/10',
  danger: 'border border-accent/60 bg-accent/10 text-[#ff8a8a] hover:bg-accent/20',
  ghost: 'text-muted hover:bg-white/5 hover:text-snow',
}

export function buttonClass(variant: keyof typeof variants = 'primary', size: 'sm' | 'md' = 'md', extra = '') {
  const s = size === 'sm' ? 'h-9 px-4 text-[13px]' : 'h-11 px-6 text-sm'
  return `btn-lift inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-[590] leading-none transition disabled:cursor-not-allowed disabled:opacity-45 ${s} ${variants[variant]} ${extra}`
}

export function Button({ variant = 'primary', size = 'md', loading, icon, className = '', children, disabled, type = 'button', ...rest }: BtnProps) {
  return (
    <button type={type} disabled={disabled || loading} className={buttonClass(variant, size, className)} {...rest}>
      {loading ? <Spinner className="size-4" /> : icon ? <Icon name={icon} className="size-4" /> : null}
      {children}
    </button>
  )
}

export function LinkButton({
  to,
  variant = 'secondary',
  size = 'md',
  icon,
  children,
  className = '',
}: {
  to: string
  variant?: keyof typeof variants
  size?: 'sm' | 'md'
  icon?: IconName
  children: ReactNode
  className?: string
}) {
  return (
    <Link to={to} className={buttonClass(variant, size, className)}>
      {icon && <Icon name={icon} className="size-4" />}
      {children}
    </Link>
  )
}

// ---------- Spinner ----------
export function Spinner({ className = 'size-5' }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-label="Loading">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

// ---------- Badge ----------
export type Tone = 'neutral' | 'good' | 'warn' | 'bad' | 'info' | 'brand' | 'hookup'
const tones: Record<Tone, string> = {
  neutral: 'bg-white/[0.07] text-muted ring-white/10',
  good: 'bg-good/10 text-good ring-good/25',
  warn: 'bg-warn/10 text-warn ring-warn/25',
  bad: 'bg-accent/10 text-[#ff7a7a] ring-accent/30',
  info: 'bg-info/10 text-info ring-info/25',
  brand: 'bg-accent/15 text-[#ff9a9a] ring-accent/35',
  hookup: 'bg-hookup/10 text-[#e27bff] ring-hookup/30',
}
export function Badge({ tone = 'neutral', children, className = '' }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none ring-1 ring-inset ${tones[tone]} ${className}`}>
      {children}
    </span>
  )
}

// ---------- Avatar ----------
export function Avatar({ src, name, size = 40 }: { src?: string | null; name: string; size?: number }) {
  const style = { width: size, height: size, fontSize: Math.max(11, size * 0.36) }
  if (src) {
    return <img src={src} alt="" loading="lazy" style={style} className="shrink-0 rounded-full bg-card object-cover ring-1 ring-white/10" />
  }
  return (
    <span style={style} className="flex shrink-0 items-center justify-center rounded-full bg-maroon font-bold text-[#ff9a9a] ring-1 ring-white/10">
      {initials(name)}
    </span>
  )
}

// ---------- Layout ----------
export function Card({ children, className = '', title, action }: { children: ReactNode; className?: string; title?: ReactNode; action?: ReactNode }) {
  return (
    <section className={`surface ${className}`}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <h2 className="text-base font-bold tracking-tight text-snow">{title}</h2>
          {action}
        </header>
      )}
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  )
}

export function PageHeader({
  title,
  subtitle,
  actions,
  back,
}: {
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  back?: { to: string; label: string }
}) {
  return (
    <div className="mb-6 animate-rise">
      {back && (
        <Link to={back.to} className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-snow">
          <Icon name="arrow-left" className="size-4" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[28px] font-[800] leading-tight tracking-[-0.02em] text-snow sm:text-[34px]">{title}</h1>
          {subtitle && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted/90">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
      </div>
    </div>
  )
}

/** A label + value pair for details. */
export function Detail({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted/60">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-snow">{children ?? '—'}</dd>
    </div>
  )
}

export function DetailGrid({ children, cols = 3 }: { children: ReactNode; cols?: 2 | 3 | 4 }) {
  const c = cols === 2 ? 'sm:grid-cols-2' : cols === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-3'
  return <dl className={`grid gap-x-8 gap-y-5 ${c}`}>{children}</dl>
}

export function Notice({ tone = 'info', children, className = '' }: { tone?: 'info' | 'warn' | 'bad'; children: ReactNode; className?: string }) {
  const t = {
    info: 'border-info/25 bg-info/[0.07] text-[#b9d3ff]',
    warn: 'border-warn/30 bg-warn/[0.08] text-[#f6cf6a]',
    bad: 'border-accent/35 bg-accent/[0.08] text-[#ffb0b0]',
  }[tone]
  return (
    <div className={`flex gap-3 rounded-2xl border px-4 py-3 text-sm leading-6 ${t} ${className}`}>
      <Icon name={tone === 'info' ? 'info' : 'alert'} className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  )
}
