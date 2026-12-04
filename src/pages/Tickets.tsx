import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTicket, useTickets, useUpdateTicket } from '../api/hooks'
import { asApiError } from '../api/client'
import type { TicketStatus } from '../api/types'
import { StatusBadge, TicketCard } from '../components/shared/Cards'
import { PersonCell } from '../components/shared/People'
import { Button, Card, Detail, DetailGrid, Notice, PageHeader } from '../components/ui/basic'
import { Boundary, ListFrame, errorMessage, useToast } from '../components/ui/feedback'
import { CharCount, Field, TextArea } from '../components/ui/form'
import { Pagination, StatusTabs } from '../components/ui/list'
import { Modal } from '../components/ui/Modal'
import { fmtDateTime, humanize } from '../lib/format'
import { apiParams } from '../lib/params'
import { useListParams } from '../lib/useListParams'

const STATUSES: TicketStatus[] = ['open', 'in_progress', 'resolved']

export function Tickets() {
  const { params, set } = useListParams()
  const status = STATUSES.includes(params.status as TicketStatus) ? params.status! : 'all'
  // The list has no search and no date filter: only status, page and limit.
  const q = useTickets(apiParams(params, ['status', 'page'], [], { status: status === 'all' ? undefined : status }))
  const c = q.data?.counts
  const all = c ? STATUSES.reduce((n, k) => n + c[k], 0) : undefined

  return (
    <>
      <PageHeader title="Support tickets" subtitle="Users send a ticket to the team. Read it, work on it and close it with an answer." />
      <div className="mb-5">
        <StatusTabs
          active={status}
          onChange={(k) => set({ status: k === 'all' ? undefined : k })}
          items={[{ key: 'all', label: 'All', count: all }, ...STATUSES.map((k) => ({ key: k, label: humanize(k), count: c?.[k] }))]}
        />
      </div>
      <ListFrame query={q} isEmpty={q.data?.tickets.length === 0} emptyTitle="No tickets" emptyText="No ticket has this status.">
        <div className="flex flex-col gap-3">{q.data?.tickets.map((t) => <TicketCard key={t._id} ticket={t} />)}</div>
      </ListFrame>
      {q.data && <Pagination pagination={q.data.pagination} onPage={(p) => set({ page: String(p) }, true)} />}
    </>
  )
}

export function TicketDetail() {
  const { id = '' } = useParams()
  const q = useTicket(id)

  return (
    <Boundary query={q} backTo={{ to: '/tickets', label: 'Back to tickets' }}>
      {(t) => (
        <>
          <PageHeader
            back={{ to: '/tickets', label: 'Support tickets' }}
            title={
              <span className="flex flex-wrap items-center gap-3">
                {t.subject}
                <StatusBadge kind="ticket" status={t.status} />
              </span>
            }
            subtitle={`Sent ${fmtDateTime(t.createdAt)}`}
          />
          <div className="space-y-6 animate-rise">
            <Card title="User" action={<Link className="text-sm font-semibold text-[#ff8a8a] hover:underline" to={`/users/${t.user._id}`}>Open user</Link>}>
              <PersonCell person={t.user} size={48} />
              <p className="mt-3 text-xs text-muted/70">Account made {fmtDateTime(t.user.createdAt)}</p>
            </Card>

            <Card title="Message">
              <p className="text-base font-semibold text-snow">{t.subject}</p>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-mist">{t.description}</p>
              <p className="mt-4 text-xs text-muted/70">A ticket has no attachments and no conversation: one text from the user, one answer from the admin.</p>
            </Card>

            <Card title="Decision">
              {t.status === 'resolved' ? (
                <div className="space-y-4">
                  <DetailGrid>
                    <Detail label="Resolved by">{t.resolvedBy?.fullName ?? '—'}</Detail>
                    <Detail label="Resolved">{fmtDateTime(t.resolvedAt)}</Detail>
                    <Detail label="Answer to the user" wide><span className="whitespace-pre-wrap font-normal leading-6 text-mist">{t.resolutionNote}</span></Detail>
                  </DetailGrid>
                  <p className="text-xs text-muted/70">A resolved ticket never opens again.</p>
                </div>
              ) : (
                <DecisionButtons id={t._id} status={t.status} />
              )}
            </Card>
          </div>
        </>
      )}
    </Boundary>
  )
}

function DecisionButtons({ id, status }: { id: string; status: TicketStatus }) {
  const m = useUpdateTicket(id)
  const toast = useToast()
  const [resolving, setResolving] = useState(false)
  const [note, setNote] = useState('')
  const [err, setErr] = useState<ReturnType<typeof asApiError> | null>(null)

  function submit(next: TicketStatus, resolutionNote?: string) {
    setErr(null)
    m.mutate(resolutionNote !== undefined ? { status: next, resolutionNote } : { status: next }, {
      onSuccess: () => {
        toast.success(next === 'resolved' ? 'Ticket resolved. The user can read your answer.' : next === 'open' ? 'Ticket reopened.' : 'Ticket marked as in progress.')
        setResolving(false)
        setNote('')
      },
      onError: (e) => {
        const a = asApiError(e)
        setErr(a)
        if (a.status !== 422) {
          toast.error(errorMessage(a))
          if (a.status === 409 || a.status === 404) setResolving(false) // the ticket is loaded again
        }
      },
    })
  }

  const trimmed = note.trim()
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">{status === 'open' ? 'This ticket is waiting for an admin.' : 'An admin works on this ticket.'}</p>
      <div className="flex flex-wrap gap-3">
        {status === 'open' && (
          <Button variant="secondary" icon="eye" loading={m.isPending && !resolving} onClick={() => submit('in_progress')}>
            In progress
          </Button>
        )}
        {status === 'in_progress' && (
          <Button variant="secondary" icon="refresh" loading={m.isPending && !resolving} onClick={() => submit('open')}>
            Reopen
          </Button>
        )}
        <Button icon="check" onClick={() => { setErr(null); setResolving(true) }}>Resolve</Button>
      </div>

      <Modal
        open={resolving}
        onClose={() => setResolving(false)}
        busy={m.isPending}
        title="Resolve this ticket"
        footer={
          <>
            <Button variant="secondary" onClick={() => setResolving(false)} disabled={m.isPending}>Cancel</Button>
            <Button loading={m.isPending} disabled={!trimmed || trimmed.length > 2000} onClick={() => submit('resolved', trimmed)}>
              Resolve ticket
            </Button>
          </>
        }
      >
        <Notice tone="warn" className="mb-4">The user can read this answer. Write it as an answer to the user. A resolved ticket never opens again.</Notice>
        <Field label="Answer to the user" htmlFor="answer" error={err?.fieldError('resolutionNote')} right={<CharCount value={trimmed} max={2000} />}>
          <TextArea id="answer" rows={6} value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: We fixed the problem. Please update the app." invalid={!!err?.fieldError('resolutionNote') || trimmed.length > 2000} />
        </Field>
        {err && err.status !== 422 && err.status !== 409 && <Notice tone="bad" className="mt-4">{errorMessage(err)}</Notice>}
      </Modal>
    </div>
  )
}
