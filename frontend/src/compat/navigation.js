import { useMemo, useSyncExternalStore } from 'react';
let revision = 0;
export const routeEvent = 'memoria:route';
const notify = () => { revision++; window.dispatchEvent(new Event(routeEvent)); };
export function subscribe(listener) {
    window.addEventListener(routeEvent, listener);
    window.addEventListener('popstate', listener);
    return () => { window.removeEventListener(routeEvent, listener); window.removeEventListener('popstate', listener); };
}
export const snapshot = () => `${location.pathname}${location.search}:${revision}`;
export const router = {
    push(href, options) { navigate(href, false, options); },
    replace(href, options) { navigate(href, true, options); },
    refresh() { notify(); },
    back() { history.back(); },
    forward() { history.forward(); },
    prefetch() { return Promise.resolve(); },
};
function navigate(href, replace, options) {
    const target = new URL(href, location.href);
    if (target.origin !== location.origin) {
        location.assign(href);
        return;
    }
    history[replace ? 'replaceState' : 'pushState'](null, '', target.pathname + target.search + target.hash);
    if (options?.scroll !== false)
        window.scrollTo(0, 0);
    notify();
}
export function useRouter() { return router; }
export function usePathname() { useSyncExternalStore(subscribe, snapshot); return location.pathname; }
export function useSearchParams() { useSyncExternalStore(subscribe, snapshot); const search = location.search; return useMemo(() => new URLSearchParams(search), [search]); }
let routeParams = {};
export function setRouteParams(params) { routeParams = params; }
export function useParams() { useSyncExternalStore(subscribe, snapshot); return routeParams; }
export class RouteError extends Error {
    href;
    constructor(href) {
        super(href ? 'Redirect' : 'This material is unavailable.');
        this.href = href;
    }
}
export function redirect(href) { throw new RouteError(href); }
export function notFound() { throw new RouteError(); }
export function unstable_rethrow(error) { if (error instanceof RouteError)
    throw error; }
