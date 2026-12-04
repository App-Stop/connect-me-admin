import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * Filters live in the URL, so a filtered list can be linked (the overview cards use this).
 * Empty values are removed. Changing any filter goes back to page 1.
 * Keys that are only for the UI (like `tab`) are kept here too; map them before you call the API.
 */
export function useListParams() {
  const [sp, setSp] = useSearchParams()

  const params = useMemo(() => Object.fromEntries(sp.entries()) as Record<string, string>, [sp])

  const set = useCallback(
    (patch: Record<string, string | undefined>, keepPage = false) => {
      setSp(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [k, v] of Object.entries(patch)) {
            if (v === undefined || v === '') next.delete(k)
            else next.set(k, v)
          }
          if (!keepPage && !('page' in patch)) next.delete('page')
          return next
        },
        { replace: true },
      )
    },
    [setSp],
  )

  const clear = useCallback(() => setSp({}, { replace: true }), [setSp])

  return { params, set, clear, page: Math.max(1, Number(params.page) || 1) }
}
