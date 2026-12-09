/**
 * ============================================================================
 * FILE: src/api/client.ts
 * PURPOSE:
 *   Central REST API client used by all frontend modules to communicate with
 *   the Spring Boot backend (`/api/*` proxied by Vite to `http://localhost:8080`).
 *
 * PRESENTATION NOTE (REST API Integration & Error Handling):
 *   1. Uses the browser's built-in `fetch()` API with `credentials: 'include'`
 *      so Spring Boot's HTTP session cookie (`JSESSIONID`) is sent automatically.
 *   2. For state-changing requests (POST, PUT, DELETE), automatically fetches a
 *      CSRF token from `GET /api/auth/csrf` and attaches it as a request header
 *      (required by Spring Security's `SecurityConfig.java`).
 *   3. Parses JSON error responses from `ApiExceptionHandler.java` and throws
 *      a typed `ApiError` so React components can display user-friendly messages.
 *   4. Dispatches a custom `'memoria:unauthorized'` window event on 401 so
 *      `AuthContext` can immediately clear the session and redirect to `/login`.
 * ============================================================================
 */

/**
 * Custom Error class carrying the HTTP status code alongside the error message.
 */
export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

interface CsrfTokenResponse {
  token: string
  headerName: string
  parameterName: string
}

/**
 * Fetches a fresh CSRF token from Spring Security (`GET /api/auth/csrf`).
 * Called automatically before every POST, PUT, PATCH, or DELETE request.
 */
async function fetchCsrfToken(signal?: AbortSignal): Promise<CsrfTokenResponse> {
  const response = await fetch('/api/auth/csrf', {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!response.ok) {
    throw new ApiError('Could not verify security token. Please try again.', response.status)
  }

  return response.json() as Promise<CsrfTokenResponse>
}

/**
 * Core HTTP helper for calling any Spring Boot REST endpoint.
 *
 * @param path    API path starting with `/api/` (e.g., `/api/notes`)
 * @param options Standard `fetch` RequestInit options (method, body, headers, signal)
 * @returns       Parsed JSON response typed as `T` (or `undefined` for 204 No Content)
 */
export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase()
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')

  // Attach CSRF token on any write operation (POST, PUT, PATCH, DELETE)
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = await fetchCsrfToken(options.signal ?? undefined)
    headers.set(csrf.headerName, csrf.token)
  }

  // Set JSON Content-Type unless sending FormData (e.g., file upload)
  if (typeof options.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  // Send the HTTP request with session cookies included
  const response = await fetch(path, {
    ...options,
    method,
    headers,
    credentials: 'include',
  })

  // Parse body safely (handles 204 No Content and non-JSON fallback errors)
  const rawText = await response.text()
  const isJson = response.headers.get('content-type')?.includes('application/json')
  const parsed = rawText ? (isJson ? JSON.parse(rawText) : { error: rawText }) : undefined

  if (!response.ok) {
    // If a protected endpoint returns 401, notify AuthContext to reset auth state
    if (response.status === 401 && !path.startsWith('/api/auth/')) {
      window.dispatchEvent(new Event('memoria:unauthorized'))
    }

    const message =
      (parsed && typeof parsed === 'object' && ('error' in parsed || 'message' in parsed)
        ? String(parsed.error || parsed.message)
        : `Request failed with status ${response.status}`)
    throw new ApiError(message, response.status)
  }

  return parsed as T
}

/**
 * Convenience helper for GET requests.
 */
export function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  return apiRequest<T>(path, { method: 'GET', signal })
}

/**
 * Convenience helper for POST requests with a JSON body.
 */
export function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return apiRequest<T>(path, {
    method: 'POST',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
}

/**
 * Convenience helper for PUT requests with a JSON body.
 */
export function apiPut<T>(path: string, body: unknown): Promise<T> {
  return apiRequest<T>(path, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

/**
 * Convenience helper for DELETE requests.
 */
export function apiDelete(path: string): Promise<void> {
  return apiRequest<void>(path, { method: 'DELETE' })
}
