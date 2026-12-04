import { useEffect, useRef, type ReactNode } from 'react'
import { Button } from './basic'
import Icon from '../Icon'

export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  busy = false,
  size = 'md',
}: {
  open: boolean
  title: ReactNode
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  busy?: boolean
  size?: 'md' | 'lg'
}) {
  const ref = useRef<HTMLDivElement>(null)
  // Keep the latest callbacks in refs so the effect only runs when the dialog opens or closes
  // (otherwise every re-render would pull the focus away from the field that is being typed in).
  const closeRef = useRef(onClose)
  const busyRef = useRef(busy)
  closeRef.current = onClose
  busyRef.current = busy

  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busyRef.current) closeRef.current()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    ref.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      prev?.focus?.()
    }
  }, [open])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => !busy && onClose()} />
      <div
        ref={ref}
        tabIndex={-1}
        className={`relative flex max-h-[92vh] w-full animate-rise flex-col rounded-t-[28px] border border-white/10 bg-[#150e0e] shadow-[0_24px_80px_rgba(0,0,0,0.65)] outline-none sm:rounded-[28px] ${size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}
      >
        <header className="flex items-start justify-between gap-4 px-6 pb-2 pt-6">
          <h2 className="text-xl font-[800] tracking-tight text-snow">{title}</h2>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="rounded-full p-1.5 text-muted transition hover:bg-white/10 hover:text-snow disabled:opacity-40">
            <Icon name="x" className="size-5" />
          </button>
        </header>
        <div className="overflow-y-auto px-6 py-3 text-sm leading-6 text-mist">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-3 px-6 pb-6 pt-4">{footer}</footer>}
      </div>
    </div>
  )
}

export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel = 'Confirm',
  tone = 'primary',
  busy,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: ReactNode
  children: ReactNode
  confirmLabel?: string
  tone?: 'primary' | 'danger'
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} loading={busy} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Modal>
  )
}
