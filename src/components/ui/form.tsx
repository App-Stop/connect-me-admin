import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import Icon from '../Icon'

export function Field({
  label,
  error,
  hint,
  htmlFor,
  children,
  right,
}: {
  label: string
  error?: string
  hint?: ReactNode
  htmlFor?: string
  children: ReactNode
  right?: ReactNode
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-end justify-between gap-3">
        <label htmlFor={htmlFor} className="text-xs font-semibold uppercase tracking-wider text-muted/80">
          {label}
        </label>
        {right}
      </div>
      {children}
      {error ? <p className="mt-1.5 text-[13px] font-medium text-[#ff8a8a]">{error}</p> : hint ? <p className="mt-1.5 text-[13px] text-muted/70">{hint}</p> : null}
    </div>
  )
}

export function Input({ invalid, className = '', ...rest }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input {...rest} aria-invalid={invalid || undefined} className={`input ${invalid ? '!border-accent/80' : ''} ${className}`} />
}

export function TextArea({ invalid, className = '', ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return <textarea {...rest} aria-invalid={invalid || undefined} className={`input ${invalid ? '!border-accent/80' : ''} ${className}`} />
}

export function Select({ className = '', children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...rest} className={`input ${className}`}>
      {children}
    </select>
  )
}

export function CharCount({ value, max }: { value: string; max: number }) {
  const over = value.length > max
  return <span className={`text-xs tabular-nums ${over ? 'font-semibold text-[#ff8a8a]' : 'text-muted/60'}`}>{value.length}/{max}</span>
}

export function Switch({ checked, onChange, label, id, disabled }: { checked: boolean; onChange: (v: boolean) => void; label?: string; id?: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      id={id}
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-50 ${checked ? 'bg-brand-b shadow-glow' : 'bg-white/15'}`}
    >
      <span className={`absolute top-1 size-5 rounded-full bg-white shadow transition-all ${checked ? 'left-6' : 'left-1'}`} />
    </button>
  )
}

export function Checkbox({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation()
        onChange(!checked)
      }}
      className={`flex size-5 shrink-0 items-center justify-center rounded-md border transition disabled:cursor-not-allowed disabled:opacity-30 ${checked ? 'border-accent bg-accent text-white' : 'border-white/25 bg-white/[0.04] hover:border-white/50'}`}
    >
      {checked && <Icon name="check" className="size-3.5" strokeWidth={3} />}
    </button>
  )
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div className="inline-flex rounded-full border border-white/10 bg-white/[0.04] p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`rounded-full px-4 py-2 text-sm font-semibold transition ${value === o.value ? 'bg-brand-b text-snow shadow-glow' : 'text-muted hover:text-snow'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Search field that waits 350 ms after the last key before it changes the URL filter. */
export function SearchBox({ value, onChange, placeholder = 'Search…', hint }: { value: string; onChange: (v: string) => void; placeholder?: string; hint?: string }) {
  const [local, setLocal] = useState(value)
  const last = useRef(value)
  const id = useId()

  // Follow the URL when it changes from outside (reset, back button).
  useEffect(() => {
    if (value !== last.current) {
      last.current = value
      setLocal(value)
    }
  }, [value])

  useEffect(() => {
    if (local === last.current) return
    const t = window.setTimeout(() => {
      last.current = local
      onChange(local.trim())
    }, 350)
    return () => window.clearTimeout(t)
  }, [local, onChange])

  return (
    <div className="relative min-w-[220px] flex-1">
      <label htmlFor={id} className="sr-only">
        {placeholder}
      </label>
      <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted/70" />
      <input
        id={id}
        type="search"
        maxLength={100}
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        placeholder={placeholder}
        title={hint}
        className="input pl-11"
      />
    </div>
  )
}
