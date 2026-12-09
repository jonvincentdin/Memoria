/**
 * ============================================================================
 * FILE: src/hooks/useAsyncData.js
 * PURPOSE:
 *   Reusable custom React hook for fetching data from any REST API endpoint.
 *   Centralizes `data`, `loading`, `error`, request cancellation (`AbortController`),
 *   and a `reload()` trigger so every page stays clean and consistent.
 *
 * REACT CONCEPTS USED:
 *   - useState    : Tracks `data`, `loading`, `error`, and a `reloadTick` counter.
 *   - useEffect   : Runs the fetcher whenever dependencies or `reloadTick` change,
 *                   and aborts stale in-flight requests on unmount/re-fetch.
 *   - useCallback : Provides a stable `reload()` function to components.
 * ============================================================================
 */

import { useCallback, useEffect, useState } from 'react'

/**
 * Executes an async fetcher function on mount and whenever `deps` change.
 *
 * @param fetcher Async function receiving an `AbortSignal` and returning data `T`.
 * @param deps    Dependency list controlling when the fetch re-runs.
 */
export function useAsyncData(fetcher, deps = []) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadTick, setReloadTick] = useState(0)

  /**
   * Increments `reloadTick` to trigger a fresh backend fetch via `useEffect`.
   */
  const reload = useCallback(() => {
    setReloadTick((tick) => tick + 1)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    fetcher(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setData(result)
          setLoading(false)
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return
        const message = err instanceof Error ? err.message : 'Something went wrong.'
        setError(message)
        setLoading(false)
      })

    // Cleanup: cancel the HTTP request if the component unmounts or dependencies change
    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadTick, ...deps])

  return { data, loading, error, reload, setData }
}
