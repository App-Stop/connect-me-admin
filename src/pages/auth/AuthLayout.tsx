import type { ReactNode } from 'react'

export default function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 size-[640px] -translate-x-1/2 rounded-full bg-accent/20 blur-[140px]" />
      <div className="relative w-full max-w-[460px] animate-rise">
        <div className="mb-8 flex flex-col items-center gap-3">
          <img src="/images/logo.png" alt="Connect Me" className="h-12 w-auto" />
          <span className="rounded-full bg-accent/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#ff9a9a] ring-1 ring-accent/30">Admin</span>
        </div>
        <div className="rounded-[32px] border border-white/10 bg-panel/85 p-7 shadow-[0_30px_90px_rgba(0,0,0,0.55)] backdrop-blur-md sm:p-9">
          <h1 className="text-[28px] font-[800] leading-tight tracking-[-0.02em] text-snow">{title}</h1>
          {subtitle && <p className="mt-2 text-sm leading-6 text-muted">{subtitle}</p>}
          <div className="mt-7">{children}</div>
        </div>
        {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
      </div>
    </div>
  )
}
