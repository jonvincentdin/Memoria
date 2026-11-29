// Keep the transport stable across Vite hot updates and dynamically imported views.
const transportKey = Symbol.for('memoria.spring.native-fetch')
const transportHost = window as unknown as Record<symbol, typeof window.fetch>
export const nativeFetch = transportHost[transportKey] ||= window.fetch.bind(window)
export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) { super(message); this.status = status }
}
export async function spring<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  if (!path.startsWith('/api/')) throw new Error('Use a same-origin API path.')
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  if (options.method && !['GET','HEAD','OPTIONS'].includes(options.method.toUpperCase())) {
    const response = await nativeFetch('/api/auth/csrf', { credentials: 'include', signal: options.signal })
    if (!response.ok) throw new ApiError('Could not prepare this request. Please retry.', response.status)
    const token = await response.json(); headers.set(token.headerName, token.token)
  }
  if (typeof options.body === 'string') headers.set('Content-Type', 'application/json')
  const response = await nativeFetch(path, { ...options, headers, credentials: 'include' })
  const text = await response.text()
  const data = text ? response.headers.get('content-type')?.includes('json') ? JSON.parse(text) : text : undefined
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/api/auth/')) window.dispatchEvent(new Event('memoria:expired'))
    throw new ApiError(data?.error || `Request failed (${response.status}).`, response.status)
  }
  if (path.startsWith('/api/auth/') && data?.userId && !data.id) data.id = data.userId
  return data as T
}
export const send = <T = any>(path: string, body: unknown, method = 'POST') => spring<T>(path, { method, body: JSON.stringify(body) })
export function utc(value?: string | null) { return value ? new Date(/(?:Z|[+-]\d\d:\d\d)$/.test(value) ? value : value + 'Z') : null }
let reads = new Map<string, Promise<any>>()
export function resetReads() { reads = new Map() }
export function read<T = any>(path: string): Promise<T> { if (!reads.has(path)) reads.set(path, spring(path)); return reads.get(path)! }
export function clearSession() { resetReads(); window.dispatchEvent(new Event('memoria:session')) }
