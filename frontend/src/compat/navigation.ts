import { useMemo, useSyncExternalStore } from 'react'

let revision = 0
export const routeEvent = 'memoria:route'
const notify = () => { revision++; window.dispatchEvent(new Event(routeEvent)) }
export function subscribe(listener: () => void) {
  window.addEventListener(routeEvent, listener); window.addEventListener('popstate', listener)
  return () => { window.removeEventListener(routeEvent, listener); window.removeEventListener('popstate', listener) }
}
export const snapshot = () => `${location.pathname}${location.search}:${revision}`
export const router = {
  push(href: string, options?: { scroll?: boolean }) { navigate(href, false, options) },
  replace(href: string, options?: { scroll?: boolean }) { navigate(href, true, options) },
  refresh() { notify() },
  back() { history.back() },
  forward() { history.forward() },
  prefetch() { return Promise.resolve() },
}
function navigate(href: string, replace: boolean, options?: { scroll?: boolean }) {
  const target = new URL(href, location.href)
  if (target.origin !== location.origin) { location.assign(href); return }
  history[replace ? 'replaceState' : 'pushState'](null, '', target.pathname + target.search + target.hash)
  if (options?.scroll !== false) window.scrollTo(0, 0)
  notify()
}
export function useRouter() { return router }
export function usePathname() { useSyncExternalStore(subscribe, snapshot); return location.pathname }
export function useSearchParams() { useSyncExternalStore(subscribe, snapshot); const search = location.search; return useMemo(() => new URLSearchParams(search), [search]) }
let routeParams: Record<string, string> = {}
export function setRouteParams(params: Record<string, string>) { routeParams = params }
export function useParams<T = Record<string, string>>() { useSyncExternalStore(subscribe, snapshot); return routeParams as T }
export class RouteError extends Error { constructor(public href?: string) { super(href ? 'Redirect' : 'This material is unavailable.') } }
export function redirect(href: string): never { throw new RouteError(href) }
export function notFound(): never { throw new RouteError() }
export function unstable_rethrow(error: unknown) { if (error instanceof RouteError) throw error }
