import { useState } from 'react'
import { Link, Navigate, NavLink, useParams } from 'react-router-dom'
import { useDateReport, useDateReports, useFieldOptions, useUpdateReport, useUserReport, useUserReports, type ReportKind } from '../api/hooks'
import { asApiError } from '../api/client'
import type { ReportStatus } from '../api/types'
import { fromDateReport, fromUserReport, ReportCard, StatusBadge, type NormReport } from '../components/shared/Cards'
import { PersonCell } from '../components/shared/People'
import { Button, Card, Detail, DetailGrid, Notice, PageHeader } from '../components/ui/basic'
import { Boundary, ListFrame, errorMessage, useToast } from '../components/ui/feedback'
import { CharCount, Field, SearchBox, Select, TextArea } from '../components/ui/form'
import { DateRange, FilterBar, FilterItem, Pagination, StatusTabs } from '../components/ui/list'
import { Modal } from '../components/ui/Modal'
import { fmtDateTime, humanize, placeLine } from '../lib/format'
import { apiParams } from '../lib/params'
import { useListParams } from '../lib/useListParams'

const STATUSES: ReportStatus[] = ['open', 'under_review', 'resolved', 'dismissed']
const isKind = (k?: string): k is ReportKind => k === 'user' || k === 'date'

function KindSwitch({ kind }: { kind: ReportKind }) {
  const cls = ({ isActive }: { isActive: boolean }) => `rounded-full px-4 py-2 text-sm font-semibold transition ${isActive ? 'bg-brand-b text-snow shadow-glow' : 'text-muted hover:text-snow'}`
  return (
    <div className="mb-6 inline-flex rounded-full border border-white/10 bg-white/[0.04] p-1" aria-label="Kind of report" data-kind={kind}>
      <NavLink to="/reports/user" className={cls}>User reports</NavLink>
      <NavLink to="/reports/date" className={cls}>Date reports</NavLink>
    </div>
  )
}

// ---------- List ----------
export function Reports() {
  const { kind } = useParams()
  if (!isKind(kind)) return <Navigate to="/reports/user" replace />
  return <ReportList kind={kind} />
}

function ReportList({ kind }: { kind: ReportKind }) {
  const { params, set, clear } = useListParams()
  const fieldOptions = useFieldOptions()
  const status = STATUSES.includes(params.status as ReportStatus) ? params.status! : 'all'

  // The user report list only knows status, search, page and limit. The date report list has more.
  const userQ = useUserReports(apiParams(params, ['status', 'search', 'page'], [], { status: status === 'all' ? undefined : status }), kind === 'user')
  const dateQ = useDateReports(
    apiParams(params, ['status', 'reportReason', 'search', 'from', 'to', 'page'], [['from', 'to']], { status: status === 'all' ? undefined : status }),
    kind === 'date',
  )
  const q = kind === 'user' ? userQ : dateQ
  const counts = q.data?.counts
  const all = counts ? STATUSES.reduce((n, k) => n + (counts[k] ?? 0), 0) : undefined
  const rows: NormReport[] = kind === 'user' ? (userQ.data?.reports ?? []).map(fromUserReport) : (dateQ.data?.dateReports ?? []).map(fromDateReport)

  return (
    <>
      <PageHeader title="Reports" subtitle="Users report other users, and report the other person after a date. Read each report and decide." />
      <KindSwitch kind={kind} />
      <div className="mb-4">
        <StatusTabs
          active={status}
          onChange={(k) => set({ status: k === 'all' ? undefined : k })}
          items={[{ key: 'all', label: 'All', count: all }, ...STATUSES.map((k) => ({ key: k, label: humanize(k), count: counts?.[k] }))]}
        />
      </div>
      <FilterBar onReset={clear} canReset={Object.keys(params).length > 0}>
        <SearchBox
          value={params.search ?? ''}
          onChange={(v) => set({ search: v })}
          placeholder="Search names, emails and text"
          hint={kind === 'user' ? 'Finds the reporter or the reported person, the reason and the description.' : 'Finds the reporter or the reported person and the description.'}
        />
        {kind === 'date' && (
          <>
            <FilterItem label="Reason">
              {/* Built from the response of the field options, not from the code. */}
              <Select aria-label="Reason" value={params.reportReason ?? ''} onChange={(e) => set({ reportReason: e.target.value })} className="w-[260px]">
                <option value="">Any</option>
                {fieldOptions.data?.dateReportReasons.map((r) => <option key={r} value={r}>{r}</option>)}
              </Select>
            </FilterItem>
            <DateRange label="Reported" from={params.from} to={params.to} onFrom={(v) => set({ from: v })} onTo={(v) => set({ to: v })} />
          </>
        )}
      </FilterBar>

      <ListFrame query={q} isEmpty={rows.length === 0} emptyTitle="No reports found" emptyText="No report matches these filters.">
        <div className="flex flex-col gap-3">{rows.map((r) => <ReportCard key={r.id} report={r} />)}</div>
      </ListFrame>
      {q.data && <Pagination pagination={q.data.pagination} onPage={(p) => set({ page: String(p) }, true)} />}
    </>
  )
}

// ---------- Details ----------
export function ReportDetail() {
  const { kind, id = '' } = useParams()
  if (!isKind(kind)) return <Navigate to="/reports/user" replace />
  return <ReportDetailInner kind={kind} id={id} />
}

function ReportDetailInner({ kind, id }: { kind: ReportKind; id: string }) {
  return kind === 'user' ? <UserReportView id={id} /> : <DateReportView id={id} />
}

function UserReportView({ id }: { id: string }) {
  const q = useUserReport(id, true)
  return (
    <Boundary query={q} backTo={{ to: '/reports/user', label: 'Back to reports' }}>
      {(r) => <ReportView r={fromUserReport(r)} />}
    </Boundary>
  )
}

function DateReportView({ id }: { id: string }) {
  const q = useDateReport(id, true)
  return (
    <Boundary query={q} backTo={{ to: '/reports/date', label: 'Back to reports' }}>
      {(r) => <ReportView r={fromDateReport(r)} />}
    </Boundary>
  )
}

function ReportView({ r }: { r: NormReport }) {
  const kind = r.kind
  const closed = r.status === 'resolved' || r.status === 'dismissed'
  return (
    <>
      <PageHeader
        back={{ to: `/reports/${kind}`, label: kind === 'user' ? 'User reports' : 'Date reports' }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {kind === 'user' ? 'User report' : 'Date report'}
            <StatusBadge kind="report" status={r.status} />
          </span>
        }
        subtitle={`Made ${fmtDateTime(r.createdAt)}`}
      />
      <div className="space-y-6 animate-rise">
              <div className="grid gap-6 md:grid-cols-2">
                <Card title="Reporter" action={<Link className="text-sm font-semibold text-[#ff8a8a] hover:underline" to={`/users/${r.reporter._id}`}>Open user</Link>}>
                  <PersonCell person={r.reporter} size={48} />
                </Card>
                <Card title="Reported person" action={<Link className="text-sm font-semibold text-[#ff8a8a] hover:underline" to={`/users/${r.reported._id}`}>Open user</Link>}>
                  <PersonCell person={r.reported} size={48} />
                  <p className="mt-4 text-xs leading-5 text-muted/80">You cannot act on the reported person here. To stop the access of this user, use “Deactivate” on the user page.</p>
                </Card>
              </div>

              <Card title="Report">
                <DetailGrid cols={2}>
                  <Detail label="Reason">{r.reason}</Detail>
                  <Detail label="Made">{fmtDateTime(r.createdAt)}</Detail>
                  <Detail label="Description" wide>
                    <span className="whitespace-pre-wrap font-normal leading-6 text-mist">{r.description || 'No description.'}</span>
                  </Detail>
                </DetailGrid>
              </Card>

              {r.date && (
                <Card title="Date" action={<Link className="text-sm font-semibold text-[#ff8a8a] hover:underline" to={`/dates/${r.date._id}`}>Open date</Link>}>
                  <DetailGrid>
                    <Detail label="Status"><StatusBadge kind="date" status={r.date.status} /></Detail>
                    <Detail label="Starts">{fmtDateTime(r.date.scheduledAt)}</Detail>
                    <Detail label="Venue">{placeLine(r.date.venueLocation)}</Detail>
                  </DetailGrid>
                </Card>
              )}

              <Card title="Decision">
                {closed && (
                  <div className="space-y-4">
                    <DetailGrid>
                      <Detail label="Outcome"><StatusBadge kind="report" status={r.status} /></Detail>
                      <Detail label="Closed by">{r.resolvedBy?.fullName ?? '—'}</Detail>
                      <Detail label="Closed">{fmtDateTime(r.resolvedAt)}</Detail>
                      <Detail label="Note" wide>{r.resolutionNote ? <span className="whitespace-pre-wrap font-normal leading-6 text-mist">{r.resolutionNote}</span> : <span className="text-muted/70">No note</span>}</Detail>
                    </DetailGrid>
                    <p className="text-xs text-muted/70">A closed report never opens again.</p>
                  </div>
                )}
                {!closed && <DecisionButtons kind={kind} id={r.id} status={r.status} />}
              </Card>
      </div>
    </>
  )
}

function DecisionButtons({ kind, id, status }: { kind: ReportKind; id: string; status: ReportStatus }) {
  const m = useUpdateReport(kind, id)
  const toast = useToast()
  const [closing, setClosing] = useState<null | 'resolved' | 'dismissed'>(null)
  const [note, setNote] = useState('')
  const [err, setErr] = useState<ReturnType<typeof asApiError> | null>(null)

  function submit(newStatus: 'under_review' | 'resolved' | 'dismissed', resolutionNote?: string) {
    setErr(null)
    m.mutate(
      // The note is optional, and never goes with under_review.
      { status: newStatus, ...(resolutionNote?.trim() ? { resolutionNote: resolutionNote.trim() } : {}) },
      {
        onSuccess: () => {
          toast.success(newStatus === 'under_review' ? 'The report is under review.' : newStatus === 'resolved' ? 'Report resolved.' : 'Report dismissed.')
          setClosing(null)
          setNote('')
        },
        onError: (e) => {
          const a = asApiError(e)
          setErr(a)
          if (a.status !== 422) {
            toast.error(errorMessage(a))
            // 409: the hook already loaded the report again. Close the dialog to show the new state.
            if (a.status === 409 || a.status === 404) setClosing(null)
          }
        },
      },
    )
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">{status === 'open' ? 'Nobody works on this report yet.' : 'An admin works on this report.'}</p>
      <div className="flex flex-wrap gap-3">
        {status === 'open' && (
          <Button variant="secondary" icon="eye" loading={m.isPending && !closing} onClick={() => submit('under_review')}>
            Under review
          </Button>
        )}
        <Button icon="check" onClick={() => { setErr(null); setClosing('resolved') }}>Resolve</Button>
        <Button variant="secondary" icon="x" onClick={() => { setErr(null); setClosing('dismissed') }}>Dismiss</Button>
      </div>

      <Modal
        open={closing !== null}
        onClose={() => setClosing(null)}
        busy={m.isPending}
        title={closing === 'resolved' ? 'Resolve this report' : 'Dismiss this report'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setClosing(null)} disabled={m.isPending}>Cancel</Button>
            <Button loading={m.isPending} disabled={note.length > 1000} onClick={() => closing && submit(closing, note)}>
              {closing === 'resolved' ? 'Resolve' : 'Dismiss'}
            </Button>
          </>
        }
      >
        <p className="mb-4">
          {closing === 'resolved' ? 'Use this when the report was right.' : 'Use this when no action is needed.'} A closed report never opens again.
        </p>
        <Notice tone="warn" className="mb-4">The reporter can read the note in the app. Do not write private remarks in it.</Notice>
        <Field label="Note (optional)" htmlFor="note" error={err?.fieldError('resolutionNote')} right={<CharCount value={note} max={1000} />}>
          <TextArea id="note" rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: We spoke to the user." invalid={!!err?.fieldError('resolutionNote') || note.length > 1000} />
        </Field>
        {err && err.status !== 422 && err.status !== 409 && <Notice tone="bad" className="mt-4">{errorMessage(err)}</Notice>}
      </Modal>
    </div>
  )
}
