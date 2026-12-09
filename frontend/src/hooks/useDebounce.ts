/**
 * ============================================================================
 * FILE: src/hooks/useDebounce.ts
 * PURPOSE:
 *   Custom React hook that delays updating a value until the user stops typing
 *   for a specified number of milliseconds. Used by search inputs so filtering
 *   feels smooth without unnecessary re-renders on every keystroke.
 *
 * REACT CONCEPTS USED:
 *   - useState  : Stores the debounced value.
 *   - useEffect : Schedules a `setTimeout` and clears it on cleanup if `value` changes.
 * ============================================================================
 */

import { useEffect, useState } from 'react'

/**
 * Returns a debounced copy of `value` that updates `delayMs` after the last change.
 */
export function useDebounce<T>(value: T, delayMs = 200): T {
  const [debounced, setDebounced] = useState<T>(value)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs)
    return () => window.clearTimeout(timer)
  }, [value, delayMs])

  return debounced
}
