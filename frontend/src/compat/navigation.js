import { useMemo, useSyncExternalStore } from 'react';
import { useLocation, useNavigate, useParams as useRouterParams } from 'react-router-dom';

let refreshRevision = 0;
let bridgeNavigate = null;
const refreshListeners = new Set();

export const routeEvent = 'memoria:route';

function notifyRefresh() {
    refreshRevision++;
    for (const listener of refreshListeners) listener();
    window.dispatchEvent(new Event(routeEvent));
}

export function registerNavigator(navigateFn) {
    bridgeNavigate = navigateFn;
    return () => {
        if (bridgeNavigate === navigateFn) bridgeNavigate = null;
    };
}

export function useRefreshRevision() {
    return useSyncExternalStore(
        (listener) => {
            refreshListeners.add(listener);
            return () => refreshListeners.delete(listener);
        },
        () => refreshRevision,
    );
}

function navigateWith(navigateFn, href, replace, options) {
    const target = new URL(href, location.href);
    if (target.origin !== location.origin) {
        location.assign(href);
        return;
    }
    const nextPath = target.pathname + target.search + target.hash;
    if (navigateFn) {
        navigateFn(nextPath, { replace });
    } else {
        history[replace ? 'replaceState' : 'pushState'](null, '', nextPath);
        window.dispatchEvent(new PopStateEvent('popstate'));
    }
    if (options?.scroll !== false) {
        window.scrollTo(0, 0);
    }
}

export const router = {
    push(href, options) { navigateWith(bridgeNavigate, href, false, options); },
    replace(href, options) { navigateWith(bridgeNavigate, href, true, options); },
    refresh() { notifyRefresh(); },
    back() { if (bridgeNavigate) bridgeNavigate(-1); else history.back(); },
    forward() { if (bridgeNavigate) bridgeNavigate(1); else history.forward(); },
    prefetch() { return Promise.resolve(); },
};

export function useRouter() {
    const navigate = useNavigate();
    return useMemo(() => ({
        push(href, options) { navigateWith(navigate, href, false, options); },
        replace(href, options) { navigateWith(navigate, href, true, options); },
        refresh() { notifyRefresh(); },
        back() { navigate(-1); },
        forward() { navigate(1); },
        prefetch() { return Promise.resolve(); },
    }), [navigate]);
}

export function usePathname() {
    return useLocation().pathname;
}

export function useSearchParams() {
    const { search } = useLocation();
    return useMemo(() => new URLSearchParams(search), [search]);
}

export function useParams() {
    return useRouterParams();
}

export class RouteError extends Error {
    href;
    constructor(href) {
        super(href ? 'Redirect' : 'This material is unavailable.');
        this.href = href;
    }
}

export function redirect(href) { throw new RouteError(href); }
export function notFound() { throw new RouteError(); }
export function unstable_rethrow(error) {
    if (error instanceof RouteError) throw error;
}
