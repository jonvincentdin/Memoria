/**
 * ============================================================================
 * FILE: src/integration/spring.js
 * PURPOSE:
 *   Core REST API client for communicating with the Java Spring Boot backend
 *   over same-origin `/api/*` endpoints.
 *
 * HOW IT WORKS:
 *   - Preserves a stable reference to native `window.fetch` across Vite HMR.
 *   - Enforces same-origin `/api/` paths so session cookies are never leaked.
 *   - Automatically fetches a fresh CSRF token from `GET /api/auth/csrf`
 *     before every mutating request (`POST`, `PUT`, `PATCH`, `DELETE`).
 *   - Includes session cookies (`credentials: 'include'`), parses JSON/text
 *     responses, normalizes auth `userId` -> `id`, and dispatches
 *     `memoria:expired` on `401` responses from protected endpoints.
 *   - Deduplicates concurrent `GET` reads per route via `read()` / `resetReads()`.
 *
 * REST API INTEGRATION:
 *   - `spring(path, options)` : Low-level authenticated fetch wrapper.
 *   - `send(path, body, method)` : JSON write helper (default `POST`).
 *   - `read(path)`            : Route-scoped cached `GET` helper.
 *   - `clearSession()`        : Resets read cache and notifies auth listeners.
 * ============================================================================
 */

// Keep the native fetch transport stable across Vite HMR and dynamically imported views.
const transportKey = Symbol.for('memoria.spring.native-fetch');
const transportHost = window;
export const nativeFetch = transportHost[transportKey] ||= window.fetch.bind(window);

export class ApiError extends Error {
    status;
    constructor(message, status) {
        super(message);
        this.status = status;
    }
}

/** Sends a same-origin REST request to Spring Boot with cookies and CSRF protection. */
export async function spring(path, options = {}) {
    if (!path.startsWith('/api/')) {
        throw new Error('Use a same-origin API path.');
    }

    const headers = new Headers(options.headers);
    headers.set('Accept', 'application/json');

    // Fetch a fresh CSRF token before any state-changing HTTP request.
    if (options.method && !['GET', 'HEAD', 'OPTIONS'].includes(options.method.toUpperCase())) {
        const response = await nativeFetch('/api/auth/csrf', { credentials: 'include', signal: options.signal });
        if (!response.ok) {
            throw new ApiError('Could not prepare this request. Please retry.', response.status);
        }
        const token = await response.json();
        headers.set(token.headerName, token.token);
    }

    if (typeof options.body === 'string') {
        headers.set('Content-Type', 'application/json');
    }

    const response = await nativeFetch(path, { ...options, headers, credentials: 'include' });
    const text = await response.text();
    const data = text
        ? (response.headers.get('content-type')?.includes('json') ? JSON.parse(text) : text)
        : undefined;

    if (!response.ok) {
        if (response.status === 401 && !path.startsWith('/api/auth/')) {
            window.dispatchEvent(new Event('memoria:expired'));
        }
        throw new ApiError(data?.error || `Request failed (${response.status}).`, response.status);
    }

    if (path.startsWith('/api/auth/') && data?.userId && !data.id) {
        data.id = data.userId;
    }
    return data;
}

/** Convenience helper for sending JSON payloads via POST/PUT/PATCH/DELETE. */
export const send = (path, body, method = 'POST') => spring(path, { method, body: JSON.stringify(body) });

/** Parses backend timestamps as UTC Date instances. */
export function utc(value) {
    return value ? new Date(/(?:Z|[+-]\d\d:\d\d)$/.test(value) ? value : value + 'Z') : null;
}

let reads = new Map();

/** Clears the per-route GET deduplication cache. */
export function resetReads() {
    reads = new Map();
}

/** Performs a deduplicated GET request for the current route lifecycle. */
export function read(path) {
    if (!reads.has(path)) {
        reads.set(path, spring(path));
    }
    return reads.get(path);
}

/** Clears cached API reads and notifies components that the auth session changed. */
export function clearSession() {
    resetReads();
    window.dispatchEvent(new Event('memoria:session'));
}
