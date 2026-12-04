import type { ReactNode } from 'react'
import type { Pagination as PaginationT } from '../../api/types'
import { rangeInvalid } from '../../lib/format'
import Icon from '../Icon'
import { Button } from './basic'

// ---------- Status tabs with counts ----------
export type TabItem = { key: string; label: string; count?: number }

export function StatusTabs({ items, active, onChange }: { items: TabItem[]; active: string; onChange: (key: string) => void }) {
  return (
    <div role="tablist" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
      {items.map((t) => {
        const on = t.key === active
        return (
          <button
            key={t.key}
            role="tab"
            aria-selected={on}
            type="button"
            onClick={() => onChange(t.key)}
            className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
              on ? 'border-accent/60 bg-accent/15 text-snow shadow-[0_0_24px_rgba(240,61,61,0.18)]' : 'border-white/10 bg-white/[0.03] text-muted hover:bg-white/[0.07] hover:text-snow'
            }`}
          >
            {t.label}
            {t.count !== undefined && (
              <span className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums ${on ? 'bg-accent text-white' : 'bg-white/10 text-muted'}`}>{t.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

// ---------- Pagination (built from pagination.totalPages, not calculated) ----------
export function Pagination({ pagination, onPage }: { pagination: PaginationT; onPage: (p: number) => void }) {
  const { page, limit, total, totalPages } = pagination
  if (total === 0) return null
  const from = (page - 1) * limit + 1
  const to = Math.min(page * limit, total)

  const pages: (number | '…')[] = []
  const add = (n: number) => n >= 1 && n <= totalPages && !pages.includes(n) && pages.push(n)
  add(1)
  if (page > 3) pages.push('…')
  for (let n = page - 1; n <= page + 1; n++) add(n)
  if (page < totalPages - 2) pages.push('…')
  add(totalPages)

  return (
    <nav className="flex flex-wrap items-center justify-between gap-3 pt-5" aria-label="Pages">
      <p className="text-sm text-muted">
        Showing <span className="font-semibold text-snow">{from}–{to}</span> of <span className="font-semibold text-snow">{total}</span>
      </p>
      {totalPages > 1 && (
        <div className="flex items-center gap-1.5">
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
            <Icon name="chevron-left" className="size-4" />
          </Button>
          {pages.map((p, i) =>
            p === '…' ? (
              <span key={`e${i}`} className="px-1 text-muted">…</span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPage(p)}
                aria-current={p === page ? 'page' : undefined}
                className={`size-9 rounded-full text-[13px] font-semibold tabular-nums transition ${p === page ? 'bg-brand-b text-snow shadow-glow' : 'text-muted hover:bg-white/10 hover:text-snow'}`}
              >
                {p}
              </button>
            ),
          )}
          <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Next page">
            <Icon name="chevron-right" className="size-4" />
          </Button>
        </div>
      )}
    </nav>
  )
}

// ---------- Filter bar ----------
export function FilterBar({ children, onReset, canReset }: { children: ReactNode; onReset?: () => void; canReset?: boolean }) {
  return (
    <div className="surface mb-4 flex flex-wrap items-end gap-3 p-4">
      {children}
      {onReset && canReset && (
        <Button variant="ghost" size="sm" icon="x" onClick={onReset} className="mb-1">
          Reset
        </Button>
      )}
    </div>
  )
}

export function FilterItem({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted/70">{label}</span>
      {children}
    </div>
  )
}

/** Two date fields (YYYY-MM-DD). "to" cannot be before "from". */
export function DateRange({
  label,
  from,
  to,
  onFrom,
  onTo,
}: {
  label: string
  from?: string
  to?: string
  onFrom: (v: string) => void
  onTo: (v: string) => void
}) {
  const bad = rangeInvalid(from, to)
  return (
    <FilterItem label={label}>
      <div className="flex items-center gap-2">
        <input type="date" aria-label={`${label} from`} value={from ?? ''} max={to || undefined} onChange={(e) => onFrom(e.target.value)} className={`input w-[150px] ${bad ? '!border-accent/80' : ''}`} />
        <span className="text-muted/60">–</span>
        <input type="date" aria-label={`${label} to`} value={to ?? ''} min={from || undefined} onChange={(e) => onTo(e.target.value)} className={`input w-[150px] ${bad ? '!border-accent/80' : ''}`} />
      </div>
      {bad && <p className="mt-1 text-[12px] font-medium text-[#ff8a8a]">The end day must be the same day or later.</p>}
    </FilterItem>
  )
}
