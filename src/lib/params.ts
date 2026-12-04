import type { Params } from '../api/hooks'
import { rangeInvalid } from './format'

/**
 * Build the query for a list call.
 * - only the keys that the chapter allows are sent (an unknown key gives 422)
 * - empty values are left out
 * - a date range whose end is before its start is not sent (the admin sees the error in the form)
 */
export function apiParams(
  url: Record<string, string>,
  allowed: readonly string[],
  ranges: readonly (readonly [string, string])[] = [],
  extra: Params = {},
): Params {
  const out: Params = {}
  for (const k of allowed) {
    const v = url[k]
    if (v !== undefined && v.trim() !== '') out[k] = v
  }
  for (const [from, to] of ranges) {
    if (rangeInvalid(out[from], out[to])) delete out[to]
  }
  for (const [k, v] of Object.entries(extra)) {
    if (v === undefined || v === '') delete out[k]
    else out[k] = v
  }
  if (!out.page || Number(out.page) < 1 || !Number.isInteger(Number(out.page))) delete out.page
  return out
}

export const PAGE_SIZE = 20
