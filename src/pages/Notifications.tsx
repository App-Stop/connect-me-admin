import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useNotification, useNotificationActions, useNotifications, type NotificationInput } from '../api/hooks'
import { asApiError } from '../api/client'
import type { AdminNotification, Audience, NotificationStatus } from '../api/types'
import Icon from '../components/Icon'
import { StatusBadge } from '../components/shared/Cards'
import { Badge, Button, Card, Detail, DetailGrid, LinkButton, Notice, PageHeader } from '../components/ui/basic'
import { Boundary, ListFrame, errorMessage, useToast } from '../components/ui/feedback'
import { CharCount, Checkbox, Field, Input, SearchBox, Segmented, Select, Switch, TextArea } from '../components/ui/form'
import { DateRange, FilterBar, FilterItem, Pagination, StatusTabs } from '../components/ui/list'
import { ConfirmDialog, Modal } from '../components/ui/Modal'
import { browserTimeZone, fmtDateTime, fmtNum, toLocalInput } from '../lib/format'
import { apiParams } from '../lib/params'
import { audienceLabel } from '../lib/status'
import { useListParams } from '../lib/useListParams'

const STATUSES: NotificationStatus[] = ['scheduled', 'processing', 'sent', 'failed', 'cancelled']
const ALLOWED = ['status', 'audience', 'hidden', 'search', 'from', 'to', 'page'] as const
const AUDIENCES: { value: Audience; label: string; text: string }[] = [
  { value: 'all', label: 'All users', text: 'Every user.' },
  { value: 'premium', label: 'ConnectMe+ users', text: 'Users who have ConnectMe+ access now.' },
  { value: 'free', label: 'Free users', text: 'Users who do not have ConnectMe+ access now.' },
]
const canHide = (s: NotificationStatus) => s === 'sent' || s === 'cancelled' // only finished messages

// ---------- List ----------
export function Notifications() {
  const { params, set, clear } = useListParams()
  const toast = useToast()
  const acts = useNotificationActions()
  const [selected, setSelected] = useState<string[]>([])

  const status = STATUSES.includes(params.status as NotificationStatus) ? params.status! : 'all'
  const hidden = params.hidden === 'true'
  const q = useNotifications(apiParams(params, ALLOWED, [['from', 'to']], { status: status === 'all' ? undefined : status, hidden: hidden ? 'true' : 'false' }))
  const c = q.data?.counts
  const all = c ? STATUSES.reduce((n, k) => n + c[k], 0) : undefined
  const rows = q.data?.notifications ?? []
  const selectable = rows.filter((n) => (hidden ? n.isHidden : canHide(n.status)))
  const chosen = selected.filter((id) => rows.some((r) => r._id === id))

  function bulk(kind: 'hide' | 'unhide') {
    const m = kind === 'hide' ? acts.hide : acts.unhide
    m.mutate(chosen, {
      onSuccess: (r) => {
        const { requested, changed } = r.data
        setSelected([])
        if (changed < requested) toast.info(`${changed} of ${requested} messages changed. The others were skipped: they were not finished or already in this state.`)
        else toast.success(r.message || 'Done')
      },
      onError: (e) => toast.error(errorMessage(e)),
    })
  }

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle="Messages that an admin sends to users. They show in the notification list of the app, and as a push."
        actions={<LinkButton to="/notifications/new" variant="primary" icon="plus">New message</LinkButton>}
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <StatusTabs
          active={status}
          onChange={(k) => set({ status: k === 'all' ? undefined : k })}
          items={[{ key: 'all', label: 'All', count: all }, ...STATUSES.map((k) => ({ key: k, label: k === 'processing' ? 'Sending' : k.charAt(0).toUpperCase() + k.slice(1), count: c?.[k] }))]}
        />
        <label className="flex items-center gap-3 text-sm font-semibold text-muted">
          <Switch checked={hidden} onChange={(v) => { setSelected([]); set({ hidden: v ? 'true' : undefined }) }} label="Show hidden messages" />
          Hidden messages
        </label>
      </div>

      <FilterBar onReset={clear} canReset={Object.keys(params).length > 0}>
        <SearchBox value={params.search ?? ''} onChange={(v) => set({ search: v })} placeholder="Search the title and the message" />
        <FilterItem label="Audience">
          <Select aria-label="Audience" value={params.audience ?? ''} onChange={(e) => set({ audience: e.target.value })} className="w-[190px]">
            <option value="">Any</option>
            {AUDIENCES.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
          </Select>
        </FilterItem>
        <DateRange label="Send time" from={params.from} to={params.to} onFrom={(v) => set({ from: v })} onTo={(v) => set({ to: v })} />
      </FilterBar>

      {chosen.length > 0 && (
        <div className="surface mb-4 flex flex-wrap items-center justify-between gap-3 px-5 py-3">
          <span className="text-sm font-semibold text-snow">{chosen.length} selected</span>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setSelected([])}>Clear</Button>
            <Button size="sm" icon="eye-off" loading={acts.hide.isPending || acts.unhide.isPending} onClick={() => bulk(hidden ? 'unhide' : 'hide')}>
              {hidden ? 'Show again' : 'Hide from list'}
            </Button>
          </div>
        </div>
      )}

      <ListFrame query={q} isEmpty={rows.length === 0} emptyTitle={hidden ? 'No hidden messages' : 'No messages'} emptyText={hidden ? 'You have not hidden any message.' : 'No message matches these filters.'}>
        <div className="flex flex-col gap-3">
          {selectable.length > 1 && (
            <div className="flex items-center gap-3 px-2 text-xs font-semibold text-muted">
              <Checkbox label="Select all on this page" checked={chosen.length === selectable.length} onChange={(v) => setSelected(v ? selectable.map((n) => n._id) : [])} />
              Select all that can be {hidden ? 'shown again' : 'hidden'} on this page
            </div>
          )}
          {rows.map((n) => (
            <NotificationRow key={n._id} n={n} selectable={hidden ? n.isHidden : canHide(n.status)} checked={chosen.includes(n._id)} onCheck={(v) => setSelected((s) => (v ? [...s, n._id] : s.filter((x) => x !== n._id)))} />
          ))}
        </div>
      </ListFrame>
      {q.data && <Pagination pagination={q.data.pagination} onPage={(p) => set({ page: String(p) }, true)} />}
    </>
  )
}

function NotificationRow({ n, selectable, checked, onCheck }: { n: AdminNotification; selectable: boolean; checked: boolean; onCheck: (v: boolean) => void }) {
  const navigate = useNavigate()
  return (
    <div className="flex items-start gap-3">
      <div className="pt-5">
        <Checkbox label={`Select ${n.title}`} checked={checked} disabled={!selectable} onChange={onCheck} />
      </div>
      <div
        role="link"
        tabIndex={0}
        onClick={() => navigate(`/notifications/${n._id}`)}
        onKeyDown={(e) => e.key === 'Enter' && navigate(`/notifications/${n._id}`)}
        className="min-w-0 flex-1 cursor-pointer rounded-2xl border border-line bg-raised/60 p-4 transition hover:border-accent/45 hover:bg-raised"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-snow">{n.title}</p>
            <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted">{n.message}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {n.isHidden && <Badge><Icon name="eye-off" className="size-3" />Hidden</Badge>}
            <Badge tone="info">{audienceLabel(n.audience)}</Badge>
            <StatusBadge kind="notification" status={n.status} />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted/80">
          <span>{n.status === 'scheduled' ? 'Sends' : 'Send time'} {fmtDateTime(n.scheduledFor)}</span>
          <span>{fmtNum(n.recipients)} recipients</span>
          <span>Push {fmtNum(n.pushSuccessCount)} ok · {fmtNum(n.pushFailureCount)} failed</span>
          <span>By {n.createdBy?.fullName ?? '—'}</span>
        </div>
      </div>
    </div>
  )
}

// ---------- Details ----------
export function NotificationDetail() {
  const { id = '' } = useParams()
  const q = useNotification(id)
  const acts = useNotificationActions()
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const [confirm, setConfirm] = useState<null | 'cancel' | 'retry' | 'hide'>(null)

  return (
    <Boundary query={q} backTo={{ to: '/notifications', label: 'Back to notifications' }}>
      {(n) => {
        function act(kind: 'cancel' | 'retry' | 'hide') {
          const onError = (e: unknown) => {
            toast.error(errorMessage(e)) // a 409 loads the message again (see the hook)
            setConfirm(null)
          }
          if (kind === 'hide') {
            acts.hide.mutate([n._id], {
              onSuccess: (r) => {
                toast[r.data.changed < r.data.requested ? 'info' : 'success'](r.data.changed < r.data.requested ? 'This message did not change.' : 'Message hidden. Users keep their copy.')
                setConfirm(null)
              },
              onError,
            })
            return
          }
          const m = kind === 'cancel' ? acts.cancel : acts.retry
          m.mutate(n._id, {
            onSuccess: (r) => {
              toast.success(r.message)
              setConfirm(null)
            },
            onError,
          })
        }
        const busy = acts.cancel.isPending || acts.retry.isPending || acts.hide.isPending
        return (
          <>
            <PageHeader
              back={{ to: '/notifications', label: 'Notifications' }}
              title={
                <span className="flex flex-wrap items-center gap-3">
                  {n.title}
                  <StatusBadge kind="notification" status={n.status} />
                  {n.isHidden && <Badge>Hidden</Badge>}
                </span>
              }
              subtitle={`Made by ${n.createdBy?.fullName ?? '—'} · ${fmtDateTime(n.createdAt)}`}
              actions={
                <>
                  {n.status === 'scheduled' && (
                    <>
                      <Button variant="secondary" icon="pencil" onClick={() => setEditing(true)}>Edit</Button>
                      <Button variant="danger" icon="x" onClick={() => setConfirm('cancel')}>Cancel message</Button>
                    </>
                  )}
                  {n.status === 'failed' && <Button icon="refresh" onClick={() => setConfirm('retry')}>Send again</Button>}
                  {canHide(n.status) && !n.isHidden && <Button variant="secondary" icon="eye-off" onClick={() => setConfirm('hide')}>Hide from list</Button>}
                </>
              }
            />
            <div className="space-y-6 animate-rise">
              {n.status === 'processing' && (
                <Notice tone="info">The message is being sent. This page loads again by itself until it is done.</Notice>
              )}
              {n.status === 'failed' && (
                <Notice tone="bad">
                  The sender could not finish after {n.attempts ?? 3} tries.{n.lastError && <> Last error: <span className="font-mono text-[13px]">{n.lastError}</span></>}
                </Notice>
              )}

              <Card title="Message">
                <p className="text-base font-semibold text-snow">{n.title}</p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-mist">{n.message}</p>
              </Card>

              <Card title="Delivery">
                <DetailGrid>
                  <Detail label="Audience">{audienceLabel(n.audience)}</Detail>
                  <Detail label="Recipients">
                    {fmtNum(n.recipients)} {n.recipients === 1 ? 'recipient' : 'recipients'}, {fmtNum(n.readCount ?? 0)} read
                  </Detail>
                  <Detail label="Copies in the app">{fmtNum(n.notificationsCreated)}</Detail>
                  <Detail label="Push worked">{fmtNum(n.pushSuccessCount)}</Detail>
                  <Detail label="Push failed">{fmtNum(n.pushFailureCount)}</Detail>
                  <Detail label="Tries">{n.attempts ?? 0}</Detail>
                </DetailGrid>
                <p className="mt-5 text-xs leading-5 text-muted/70">A user with no push token gets the message in the list of the app, but no push. So “push worked” can be much lower than the recipients.</p>
              </Card>

              <Card title="Times">
                <DetailGrid>
                  <Detail label="Send time">{fmtDateTime(n.scheduledFor)}</Detail>
                  <Detail label="Time zone of the admin">{n.timezone ?? '—'}</Detail>
                  <Detail label="Started">{fmtDateTime(n.startedAt)}</Detail>
                  <Detail label="Finished">{fmtDateTime(n.sentAt)}</Detail>
                  <Detail label="Cancelled">{fmtDateTime(n.cancelledAt)}</Detail>
                  <Detail label="Hidden">{n.hiddenAt ? fmtDateTime(n.hiddenAt) : 'No'}</Detail>
                </DetailGrid>
              </Card>
            </div>

            {editing && <EditModal n={n} onClose={() => setEditing(false)} />}

            <ConfirmDialog open={confirm === 'cancel'} onClose={() => setConfirm(null)} busy={busy} tone="danger" confirmLabel="Cancel message" title="Cancel this message?" onConfirm={() => act('cancel')}>
              <p>The message will not be sent. Only a message that still waits for its time can be cancelled: if the sender has taken it, this will fail.</p>
            </ConfirmDialog>
            <ConfirmDialog open={confirm === 'retry'} onClose={() => setConfirm(null)} busy={busy} confirmLabel="Send again" title="Send this message again?" onConfirm={() => act('retry')}>
              <p>The sender takes the message again at once. Users who already have it do not get it a second time.</p>
            </ConfirmDialog>
            <ConfirmDialog open={confirm === 'hide'} onClose={() => setConfirm(null)} busy={busy} confirmLabel="Hide message" title="Hide this message?" onConfirm={() => act('hide')}>
              <p>It leaves your list. The users keep their copy, and the numbers stay. You can show it again from the hidden messages.</p>
            </ConfirmDialog>
            {n.isHidden && (
              <HiddenNote id={n._id} />
            )}
          </>
        )
      }}
    </Boundary>
  )
}

function HiddenNote({ id }: { id: string }) {
  const acts = useNotificationActions()
  const toast = useToast()
  return (
    <div className="mt-6">
      <Notice tone="info">
        You hid this message. The users keep their copy.{' '}
        <button
          type="button"
          className="font-semibold underline"
          onClick={() => acts.unhide.mutate([id], { onSuccess: () => toast.success('Message shown again.'), onError: (e) => toast.error(errorMessage(e)) })}
        >
          Show it again
        </button>
      </Notice>
    </div>
  )
}

// ---------- Form shared by "new" and "edit" ----------
type FormState = { audience: Audience; title: string; message: string; mode: 'now' | 'later'; when: string }

function validate(f: FormState, forEdit: boolean) {
  const e: Partial<Record<'title' | 'message' | 'when', string>> = {}
  if (!f.title.trim()) e.title = 'Enter a title.'
  else if (f.title.trim().length > 120) e.title = 'The title can have up to 120 characters.'
  if (!f.message.trim()) e.message = 'Enter a message.'
  else if (f.message.trim().length > 500) e.message = 'The message can have up to 500 characters.'
  if (f.mode === 'later' || forEdit) {
    const t = new Date(f.when).getTime()
    if (!f.when || Number.isNaN(t)) e.when = 'Pick a date and time.'
    else if (t < Date.now() + 60_000) e.when = 'The time must be at least 1 minute from now.'
    else if (t > Date.now() + 365 * 24 * 3600 * 1000) e.when = 'The time must be at most 1 year from now.'
  }
  return e
}

function MessageForm({ f, setF, errors, server }: { f: FormState; setF: (f: FormState) => void; errors: ReturnType<typeof validate>; server: ReturnType<typeof asApiError> | null }) {
  const s = (name: string) => server?.fieldError(name)
  const upd = (p: Partial<FormState>) => setF({ ...f, ...p })
  return (
    <div className="space-y-5">
      <Field label="Audience" htmlFor="aud" error={s('audience')} hint={AUDIENCES.find((a) => a.value === f.audience)?.text + ' Deleted and deactivated users never get a message.'}>
        <Select id="aud" value={f.audience} onChange={(e) => upd({ audience: e.target.value as Audience })}>
          {AUDIENCES.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
        </Select>
      </Field>
      <Field label="Title" htmlFor="title" error={errors.title ?? s('title')} right={<CharCount value={f.title.trim()} max={120} />}>
        <Input id="title" value={f.title} onChange={(e) => upd({ title: e.target.value })} placeholder="New feature" invalid={!!(errors.title ?? s('title'))} />
      </Field>
      <Field label="Message" htmlFor="msg" error={errors.message ?? s('message')} right={<CharCount value={f.message.trim()} max={500} />}>
        <TextArea id="msg" rows={5} value={f.message} onChange={(e) => upd({ message: e.target.value })} placeholder="You can now see who viewed your profile." invalid={!!(errors.message ?? s('message'))} />
      </Field>
    </div>
  )
}

function ScheduleFields({ f, setF, errors, server }: { f: FormState; setF: (f: FormState) => void; errors: ReturnType<typeof validate>; server: ReturnType<typeof asApiError> | null }) {
  const tz = browserTimeZone()
  return (
    <Field label="Send time" htmlFor="when" error={errors.when ?? server?.fieldError('scheduledFor')} hint={`Your time zone: ${tz}. The time is sent to the backend in UTC.`}>
      <input id="when" type="datetime-local" value={f.when} onChange={(e) => setF({ ...f, when: e.target.value })} className={`input ${errors.when ? '!border-accent/80' : ''}`} />
    </Field>
  )
}

// ---------- New ----------
export function NotificationNew() {
  const navigate = useNavigate()
  const toast = useToast()
  const { create } = useNotificationActions()
  const [f, setF] = useState<FormState>({ audience: 'all', title: '', message: '', mode: 'now', when: '' })
  const [showErrors, setShowErrors] = useState(false)
  const [server, setServer] = useState<ReturnType<typeof asApiError> | null>(null)
  const [confirm, setConfirm] = useState(false)

  const errors = useMemo(() => validate(f, false), [f])
  const visibleErrors = showErrors ? errors : {}
  const invalid = Object.keys(errors).length > 0

  function send() {
    setServer(null)
    const body: NotificationInput = { audience: f.audience, title: f.title.trim(), message: f.message.trim() }
    if (f.mode === 'later') {
      body.scheduledFor = new Date(f.when).toISOString() // UTC
      body.timezone = browserTimeZone()
    }
    create.mutate(body, {
      onSuccess: (r) => {
        toast.success(r.message)
        navigate(`/notifications/${r.data._id}`, { replace: true })
      },
      onError: (e) => {
        const a = asApiError(e)
        setServer(a)
        setConfirm(false)
        if (a.status !== 422) toast.error(errorMessage(a))
      },
    })
  }

  function submit() {
    setShowErrors(true)
    if (invalid) return
    if (f.mode === 'now') setConfirm(true) // sending now cannot be called back
    else send()
  }

  const unclaimed = server?.unclaimed(['audience', 'title', 'message', 'scheduledFor', 'timezone']) ?? []

  return (
    <>
      <PageHeader back={{ to: '/notifications', label: 'Notifications' }} title="New message" subtitle="Send a message to many users now, or plan it for later." />
      <Card className="max-w-2xl">
        <div className="space-y-6">
          <MessageForm f={f} setF={setF} errors={visibleErrors} server={server} />
          <div>
            <span className="label">When</span>
            <Segmented value={f.mode} onChange={(mode) => setF({ ...f, mode })} options={[{ value: 'now', label: 'Send now' }, { value: 'later', label: 'Plan for later' }]} />
          </div>
          {f.mode === 'later' && <ScheduleFields f={f} setF={setF} errors={visibleErrors} server={server} />}
          {unclaimed.length > 0 && <Notice tone="bad">{unclaimed.map((u) => u.message).join(' · ')}</Notice>}
          <div className="flex flex-wrap gap-3 pt-2">
            <Button icon="send" loading={create.isPending && !confirm} onClick={submit}>{f.mode === 'now' ? 'Send now' : 'Plan message'}</Button>
            <LinkButton to="/notifications" variant="ghost">Cancel</LinkButton>
          </div>
        </div>
      </Card>

      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} busy={create.isPending} confirmLabel="Send now" title="Send this message now?" onConfirm={send}>
        <div className="space-y-3">
          <p>
            This goes to <b className="text-snow">{AUDIENCES.find((a) => a.value === f.audience)?.label.toLowerCase()}</b> at once, as a message in the app and as a push. It cannot be called back.
          </p>
          <div className="rounded-2xl border border-line bg-white/[0.03] p-4">
            <p className="font-semibold text-snow">{f.title.trim()}</p>
            <p className="mt-1 whitespace-pre-wrap text-mist">{f.message.trim()}</p>
          </div>
        </div>
      </ConfirmDialog>
    </>
  )
}

// ---------- Edit (only a scheduled message) ----------
function EditModal({ n, onClose }: { n: AdminNotification; onClose: () => void }) {
  const toast = useToast()
  const { update } = useNotificationActions()
  const initial: FormState = { audience: n.audience, title: n.title, message: n.message, mode: 'later', when: toLocalInput(n.scheduledFor) }
  const [f, setF] = useState<FormState>(initial)
  const [server, setServer] = useState<ReturnType<typeof asApiError> | null>(null)
  const [show, setShow] = useState(false)

  const errors = useMemo(() => validate(f, true), [f])

  function save() {
    setShow(true)
    if (Object.keys(errors).length) return
    // Send only the fields that changed. A new time needs the time zone too.
    const body: NotificationInput = {}
    if (f.audience !== n.audience) body.audience = f.audience
    if (f.title.trim() !== n.title) body.title = f.title.trim()
    if (f.message.trim() !== n.message) body.message = f.message.trim()
    if (f.when !== initial.when) {
      body.scheduledFor = new Date(f.when).toISOString()
      body.timezone = browserTimeZone()
    }
    if (Object.keys(body).length === 0) {
      toast.info('Nothing changed.')
      onClose()
      return
    }
    setServer(null)
    update.mutate(
      { id: n._id, body },
      {
        onSuccess: (r) => {
          toast.success(r.message || 'Notification updated successfully')
          onClose()
        },
        onError: (e) => {
          const a = asApiError(e)
          setServer(a)
          if (a.status !== 422) {
            toast.error(errorMessage(a))
            if (a.status === 409 || a.status === 404) onClose() // the message is loaded again
          }
        },
      },
    )
  }

  return (
    <Modal
      open
      size="lg"
      title="Edit message"
      onClose={onClose}
      busy={update.isPending}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={update.isPending}>Cancel</Button>
          <Button loading={update.isPending} onClick={save}>Save changes</Button>
        </>
      }
    >
      <div className="space-y-5">
        <MessageForm f={f} setF={setF} errors={show ? errors : {}} server={server} />
        <ScheduleFields f={f} setF={setF} errors={show ? errors : {}} server={server} />
        {server && server.status !== 422 && <Notice tone="bad">{errorMessage(server)}</Notice>}
      </div>
    </Modal>
  )
}
