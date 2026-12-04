import { useMemo, useState } from 'react'
import { useSettings, useUpdateSettings } from '../api/hooks'
import { asApiError } from '../api/client'
import type { Settings as SettingsT } from '../api/types'
import { Badge, Button, Card, Notice, PageHeader } from '../components/ui/basic'
import { Boundary, errorMessage, useToast } from '../components/ui/feedback'
import { Field, Input, Switch } from '../components/ui/form'
import { ConfirmDialog } from '../components/ui/Modal'
import { fmtDateTime } from '../lib/format'

type NumKey = Exclude<keyof Omit<SettingsT, 'updatedAt'>, 'usageLimitsEnabled' | 'waitlistOpen'>

// A free member gets the larger of the waitlist number and the free number.
const FREE_PAIR: Partial<Record<NumKey, NumKey>> = {
  waitlistRequestsPerDay: 'freeRequestsPerDay',
  waitlistDatePlansPerWeek: 'freeDatePlansPerWeek',
  waitlistBroadcastsPerDay: 'freeBroadcastsPerDay',
}
type Def = { key: NumKey; label: string; unit: string; min: number; max: number; help: string; applies: string }

const SECTIONS: { title: string; subtitle?: string; fields: Def[] }[] = [
  {
    title: 'Requests, broadcasts and dates',
    fields: [
      { key: 'broadcastDurationMinutes', label: 'Broadcast duration', unit: 'minutes', min: 1, max: 1440, help: 'How long a broadcast stays live.', applies: 'To broadcasts that start after the change.' },
      { key: 'requestExpiryHours', label: 'Request expiry', unit: 'hours', min: 1, max: 720, help: 'How long a request waits for an answer before it expires.', applies: 'To requests that are sent after the change.' },
      { key: 'requestCooldownMinutes', label: 'Request cooldown', unit: 'minutes', min: 0, max: 1440, help: 'How long a person must wait to send a new request after a cancellation. 0 means no wait.', applies: 'To cancellations after the change.' },
      { key: 'suggestChangeLimit', label: 'Suggested changes per request', unit: 'times', min: 1, max: 10, help: 'How many times one request can get a suggestion for a change.', applies: 'At once, also for open requests.' },
      { key: 'dateEnRouteLeadTimeMinutes', label: 'On-the-way lead time', unit: 'minutes', min: 1, max: 1440, help: 'How long before the start time a person can mark “on the way”.', applies: 'At once, also for planned dates.' },
      { key: 'dateExpiryGraceHours', label: 'Date expiry grace', unit: 'hours', min: 1, max: 168, help: 'How long after its start time an unfinished date stays open. Then it is marked expired.', applies: 'At once, also for existing dates.' },
      { key: 'dateMinGapMinutes', label: 'Minimum gap between dates', unit: 'minutes', min: 1, max: 720, help: 'The least time between two accepted dates of one person.', applies: 'To dates accepted after the change.' },
    ],
  },
  {
    title: 'Chat and profile views',
    fields: [
      { key: 'messageEditWindowMinutes', label: 'Message edit window', unit: 'minutes', min: 1, max: 1440, help: 'How long a sender can edit a chat message.', applies: 'To messages sent after the change.' },
      { key: 'profileViewNotifyCooldownHours', label: 'Profile view notify cooldown', unit: 'hours', min: 0, max: 720, help: 'How long before the same viewer can notify the same person again about a profile view. 0 means every view notifies.', applies: 'After the change.' },
    ],
  },
  {
    title: 'Free-tier limits',
    subtitle: 'How often a free user can use a function in a time.',
    fields: [
      { key: 'freeRequestsPerDay', label: 'Requests per day', unit: 'per day', min: 1, max: 1000, help: 'Connect requests and date requests that a free user can send directly in one calendar day. One shared number.', applies: 'See the master switch.' },
      { key: 'freeDatePlansPerWeek', label: 'Date plans per week', unit: 'per week', min: 1, max: 1000, help: 'Date plans that a free user can send directly in one calendar week. The week starts on Sunday.', applies: 'See the master switch.' },
      { key: 'freeProfileOptimizationsPerMonth', label: 'Profile optimizations per month', unit: 'per month', min: 1, max: 1000, help: 'AI profile optimizations of a free user in one calendar month.', applies: 'See the master switch.' },
      { key: 'freeBroadcastsPerDay', label: 'Broadcasts per day (free)', unit: 'per day', min: 1, max: 100, help: 'Broadcasts that a free user can start in one calendar day. Cannot be more than the ConnectMe+ number.', applies: 'See the master switch.' },
      { key: 'premiumBroadcastsPerDay', label: 'Broadcasts per day (ConnectMe+)', unit: 'per day', min: 1, max: 100, help: 'Broadcasts that a ConnectMe+ user can start in one calendar day. This is their only limit.', applies: 'See the master switch.' },
      { key: 'freeAiWritingPerDay', label: 'AI writing per day', unit: 'per day', min: 1, max: 1000, help: 'Chat AI writing calls of a free user in one calendar day.', applies: 'See the master switch.' },
    ],
  },
  {
    title: 'Website waitlist',
    subtitle: 'A free user who made the account with an email from the waitlist is a waitlist member. A free member gets these higher limits.',
    fields: [
      { key: 'waitlistRequestsPerDay', label: 'Requests per day (member)', unit: 'per day', min: 1, max: 1000, help: 'Connect requests and date requests of a free member in one day. One shared number.', applies: 'At once, to all members. The limits work only while the master switch is on.' },
      { key: 'waitlistDatePlansPerWeek', label: 'Date plans per week (member)', unit: 'per week', min: 1, max: 1000, help: 'Date plans of a free member in one week. The week starts on Sunday.', applies: 'At once, to all members. The limits work only while the master switch is on.' },
      { key: 'waitlistBroadcastsPerDay', label: 'Broadcasts per day (member)', unit: 'per day', min: 1, max: 100, help: 'Broadcasts of a free member in one day. Cannot be more than the ConnectMe+ number.', applies: 'At once, to all members. The limits work only while the master switch is on.' },
    ],
  },
]

const NUM_KEYS = SECTIONS.flatMap((s) => s.fields.map((f) => f.key))
const DEFS = Object.fromEntries(SECTIONS.flatMap((s) => s.fields).map((f) => [f.key, f])) as Record<NumKey, Def>

export default function Settings() {
  const q = useSettings()
  return (
    <>
      <PageHeader title="Settings" subtitle="Settings of the platform. A change affects all users, so treat this screen with care." />
      <Boundary query={q}>{(data) => <SettingsForm key={data.updatedAt} data={data} />}</Boundary>
    </>
  )
}

function SettingsForm({ data }: { data: SettingsT }) {
  const toast = useToast()
  const m = useUpdateSettings()
  const [nums, setNums] = useState<Record<NumKey, string>>(() => Object.fromEntries(NUM_KEYS.map((k) => [k, String(data[k])])) as Record<NumKey, string>)
  const [limitsOn, setLimitsOn] = useState(data.usageLimitsEnabled)
  const [waitOpen, setWaitOpen] = useState(data.waitlistOpen)
  const [confirm, setConfirm] = useState(false)
  const [server, setServer] = useState<ReturnType<typeof asApiError> | null>(null)

  // Local checks: each value must be a whole number in the allowed range.
  const errors = useMemo(() => {
    const e: Partial<Record<NumKey, string>> = {}
    for (const k of NUM_KEYS) {
      const v = nums[k].trim() === '' ? NaN : Number(nums[k])
      const d = DEFS[k]
      if (!Number.isInteger(v)) e[k] = 'Enter a whole number.'
      else if (v < d.min || v > d.max) e[k] = `Use a number from ${d.min} to ${d.max}.`
    }
    const free = Number(nums.freeBroadcastsPerDay)
    const prem = Number(nums.premiumBroadcastsPerDay)
    if (!e.freeBroadcastsPerDay && !e.premiumBroadcastsPerDay && free > prem) e.freeBroadcastsPerDay = 'Cannot be more than the ConnectMe+ broadcasts per day.'
    const wait = Number(nums.waitlistBroadcastsPerDay)
    if (!e.waitlistBroadcastsPerDay && !e.premiumBroadcastsPerDay && wait > prem) e.waitlistBroadcastsPerDay = 'Cannot be more than the ConnectMe+ broadcasts per day.'
    return e
  }, [nums])

  // Send only the fields that changed.
  const changed = useMemo(() => {
    const body: Partial<Omit<SettingsT, 'updatedAt'>> = {}
    for (const k of NUM_KEYS) {
      const v = Number(nums[k])
      if (nums[k].trim() !== '' && Number.isInteger(v) && v !== data[k]) body[k] = v
    }
    if (limitsOn !== data.usageLimitsEnabled) body.usageLimitsEnabled = limitsOn
    if (waitOpen !== data.waitlistOpen) body.waitlistOpen = waitOpen
    return body
  }, [nums, limitsOn, waitOpen, data])

  const changedKeys = Object.keys(changed)
  const hasErrors = Object.keys(errors).length > 0
  const turningOn = changed.usageLimitsEnabled === true

  function save() {
    setServer(null)
    m.mutate(changed, {
      onSuccess: (r) => {
        toast.success(r.message || 'Settings updated successfully')
        setConfirm(false) // the form fills again from the response (key = updatedAt)
      },
      onError: (e) => {
        const a = asApiError(e)
        setServer(a)
        setConfirm(false)
        if (a.status !== 422) toast.error(errorMessage(a))
      },
    })
  }

  const reset = () => {
    setNums(Object.fromEntries(NUM_KEYS.map((k) => [k, String(data[k])])) as Record<NumKey, string>)
    setLimitsOn(data.usageLimitsEnabled)
    setWaitOpen(data.waitlistOpen)
    setServer(null)
  }

  const unclaimed = server?.unclaimed([...NUM_KEYS, 'usageLimitsEnabled', 'waitlistOpen']) ?? []

  return (
    <div className="space-y-6 animate-rise pb-28">
      {SECTIONS.map((sec) => (
        <Card key={sec.title} title={sec.title}>
          {sec.subtitle && <p className="-mt-1 mb-5 text-sm text-muted">{sec.subtitle}</p>}

          {/* The master switch is the first thing in the free-tier section. */}
          {sec.title === 'Free-tier limits' && (
            <div className="mb-6 rounded-2xl border border-line bg-raised/60 p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-snow">Usage limits <Badge tone={limitsOn ? 'good' : 'neutral'} className="ml-2 align-middle">{limitsOn ? 'On' : 'Off'}</Badge></p>
                  <p className="mt-1 max-w-xl text-sm leading-6 text-muted">The master switch of all free-tier limits. While it is off, uses are counted but never blocked.</p>
                </div>
                <Switch checked={limitsOn} onChange={setLimitsOn} label="Usage limits enabled" />
              </div>
              {turningOn && (
                <Notice tone="warn" className="mt-4">
                  Turning the limits on clears all usage counters first, so nobody starts the new period as blocked. You will be asked to confirm before it is saved.
                </Notice>
              )}
              {server?.fieldError('usageLimitsEnabled') && <p className="mt-2 text-sm text-[#ff8a8a]">{server.fieldError('usageLimitsEnabled')}</p>}
            </div>
          )}

          {sec.title === 'Website waitlist' && (
            <div className="mb-6 rounded-2xl border border-line bg-raised/60 p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-snow">Waitlist open <Badge tone={waitOpen ? 'good' : 'neutral'} className="ml-2 align-middle">{waitOpen ? 'Open' : 'Closed'}</Badge></p>
                  <p className="mt-1 max-w-xl text-sm leading-6 text-muted">While it is on, people can join the waitlist on the website.</p>
                </div>
                <Switch checked={waitOpen} onChange={setWaitOpen} label="Waitlist open" />
              </div>
              {!waitOpen && (
                <Notice tone="warn" className="mt-4">
                  Nobody new can join. Members keep the benefit, and a person who is already on the list can still become a member.
                </Notice>
              )}
              {server?.fieldError('waitlistOpen') && <p className="mt-2 text-sm text-[#ff8a8a]">{server.fieldError('waitlistOpen')}</p>}
            </div>
          )}

          <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
            {sec.fields.map((f) => {
              const err = errors[f.key] ?? server?.fieldError(f.key)
              const isChanged = f.key in changed
              // A member gets the larger of the two numbers: tell the admin when the waitlist number has no effect.
              const freeKey = FREE_PAIR[f.key]
              const lessThanFree = !err && freeKey !== undefined && Number.isInteger(Number(nums[f.key])) && Number(nums[f.key]) < Number(nums[freeKey])
              return (
                <Field
                  key={f.key}
                  label={f.label}
                  htmlFor={f.key}
                  error={err}
                  hint={
                    <>
                      {f.help}
                      <br />
                      <span className="text-muted/50">Applies: {f.applies}</span>
                      {lessThanFree && (
                        <span className="mt-1 block font-medium text-warn">
                          This is less than the free number ({nums[freeKey!]}). A member gets the larger number, so members get {nums[freeKey!]}.
                        </span>
                      )}
                    </>
                  }
                  right={isChanged ? <Badge tone="brand">Changed</Badge> : undefined}
                >
                  <div className="relative">
                    <Input
                      id={f.key}
                      inputMode="numeric"
                      value={nums[f.key]}
                      onChange={(e) => setNums({ ...nums, [f.key]: e.target.value })}
                      invalid={!!err}
                      className="pr-[132px]"
                    />
                    <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-muted/70">
                      {f.unit} · {f.min}–{f.max}
                    </span>
                  </div>
                </Field>
              )
            })}
          </div>
        </Card>
      ))}

      <p className="text-xs text-muted/70">Last changed {fmtDateTime(data.updatedAt)}. The backend logs each change with the admin and the old and new values.</p>
      {unclaimed.length > 0 && <Notice tone="bad">{unclaimed.map((u) => u.message).join(' · ')}</Notice>}

      {/* Save bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-ink/90 backdrop-blur-md lg:pl-[272px]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <p className="text-sm text-muted">
            {changedKeys.length === 0 ? 'No changes yet.' : <><b className="text-snow">{changedKeys.length}</b> {changedKeys.length === 1 ? 'setting' : 'settings'} changed.</>}
            {hasErrors && changedKeys.length > 0 && <span className="ml-2 text-[#ff8a8a]">Fix the errors to save.</span>}
          </p>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={reset} disabled={changedKeys.length === 0 || m.isPending}>Discard</Button>
            <Button onClick={() => setConfirm(true)} disabled={changedKeys.length === 0 || hasErrors}>Save changes</Button>
          </div>
        </div>
      </div>

      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} busy={m.isPending} confirmLabel="Save for all users" title="Save these settings?" onConfirm={save}>
        <div className="space-y-4">
          <Notice tone="warn">This changes the platform. The change is for <b>all users</b>.</Notice>
          <ul className="space-y-1.5">
            {changedKeys.map((k) => {
              const isBool = k === 'usageLimitsEnabled' || k === 'waitlistOpen'
              const label = k === 'usageLimitsEnabled' ? 'Usage limits' : k === 'waitlistOpen' ? 'Waitlist open' : DEFS[k as NumKey].label
              const from = isBool ? ((data as unknown as Record<string, boolean>)[k] ? 'On' : 'Off') : String(data[k as NumKey])
              const to = isBool ? ((changed as Record<string, boolean>)[k] ? 'On' : 'Off') : String((changed as Record<string, number>)[k])
              return (
                <li key={k} className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.04] px-3 py-2">
                  <span className="text-mist">{label}</span>
                  <span className="font-mono text-xs"><span className="text-muted/70">{from}</span> → <b className="text-snow">{to}</b></span>
                </li>
              )
            })}
          </ul>
          {turningOn && <Notice tone="warn">Turning the usage limits on clears all usage counters first. After that, nobody starts the new period as blocked.</Notice>}
        </div>
      </ConfirmDialog>
    </div>
  )
}
