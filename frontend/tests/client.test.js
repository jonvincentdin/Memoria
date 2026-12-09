import { afterEach, beforeEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'

import {
  ApiError,
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
  apiPut,
  apiRequest,
} from '../src/api/client.js'

function mockResponse({ status = 200, body, contentType = 'application/json' } = {}) {
  const headers = new Headers()
  if (contentType) {
    headers.set('content-type', contentType)
  }
  const textBody =
    body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body)

  return {
    ok: status >= 200 && status < 300,
    status,
    headers,
    async text() {
      return textBody
    },
    async json() {
      return typeof body === 'string' ? JSON.parse(body) : body
    },
  }
}

describe('API client', () => {
  const originalFetch = globalThis.fetch
  const originalWindow = globalThis.window
  let fetchCalls

  beforeEach(() => {
    fetchCalls = []
    globalThis.window = new EventTarget()
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    globalThis.window = originalWindow
  })

  it('apiGet includes credentials, sets Accept: application/json, and returns parsed JSON', async () => {
    globalThis.fetch = async (url, options) => {
      fetchCalls.push({ url, options })
      return mockResponse({ status: 200, body: { id: 1, title: 'Cell Biology' } })
    }

    const result = await apiGet('/api/notes/1')

    assert.deepEqual(result, { id: 1, title: 'Cell Biology' })
    assert.equal(fetchCalls.length, 1)
    assert.equal(fetchCalls[0].url, '/api/notes/1')
    assert.equal(fetchCalls[0].options.method, 'GET')
    assert.equal(fetchCalls[0].options.credentials, 'include')
    assert.equal(new Headers(fetchCalls[0].options.headers).get('accept'), 'application/json')
  })

  it('apiPost, apiPut, and apiDelete fetch a fresh CSRF token and send the CSRF header', async () => {
    const csrfPayload = {
      token: 'csrf-token-123',
      headerName: 'X-XSRF-TOKEN',
      parameterName: '_csrf',
    }

    globalThis.fetch = async (url, options) => {
      fetchCalls.push({ url, options })
      if (url === '/api/auth/csrf') {
        return mockResponse({ status: 200, body: csrfPayload })
      }
      if (options.method === 'DELETE') {
        return mockResponse({ status: 204 })
      }
      return mockResponse({ status: 200, body: { ok: true } })
    }

    const created = await apiPost('/api/notes', { title: 'New Note' })
    assert.deepEqual(created, { ok: true })

    const updated = await apiPut('/api/notes/1', { title: 'Updated Note' })
    assert.deepEqual(updated, { ok: true })

    const deleted = await apiDelete('/api/notes/1')
    assert.equal(deleted, undefined)

    assert.equal(fetchCalls.length, 6)

    // POST
    assert.equal(fetchCalls[0].url, '/api/auth/csrf')
    assert.equal(fetchCalls[1].url, '/api/notes')
    assert.equal(fetchCalls[1].options.method, 'POST')
    const postHeaders = new Headers(fetchCalls[1].options.headers)
    assert.equal(postHeaders.get('x-xsrf-token'), 'csrf-token-123')
    assert.equal(postHeaders.get('content-type'), 'application/json')
    assert.equal(fetchCalls[1].options.body, JSON.stringify({ title: 'New Note' }))

    // PUT
    assert.equal(fetchCalls[2].url, '/api/auth/csrf')
    assert.equal(fetchCalls[3].url, '/api/notes/1')
    assert.equal(fetchCalls[3].options.method, 'PUT')
    const putHeaders = new Headers(fetchCalls[3].options.headers)
    assert.equal(putHeaders.get('x-xsrf-token'), 'csrf-token-123')
    assert.equal(putHeaders.get('content-type'), 'application/json')
    assert.equal(fetchCalls[3].options.body, JSON.stringify({ title: 'Updated Note' }))

    // DELETE
    assert.equal(fetchCalls[4].url, '/api/auth/csrf')
    assert.equal(fetchCalls[5].url, '/api/notes/1')
    assert.equal(fetchCalls[5].options.method, 'DELETE')
    const deleteHeaders = new Headers(fetchCalls[5].options.headers)
    assert.equal(deleteHeaders.get('x-xsrf-token'), 'csrf-token-123')
  })

  it('preserves browser Content-Type for FormData uploads and handles 204 No Content', async () => {
    globalThis.fetch = async (url, options) => {
      fetchCalls.push({ url, options })
      if (url === '/api/auth/csrf') {
        return mockResponse({
          status: 200,
          body: { token: 'upload-csrf', headerName: 'X-CSRF-TOKEN', parameterName: '_csrf' },
        })
      }
      return mockResponse({ status: 204 })
    }

    const formData = new FormData()
    formData.append('file', new Blob(['hello'], { type: 'text/plain' }), 'notes.txt')

    const result = await apiRequest('/api/notes/import', {
      method: 'POST',
      body: formData,
    })

    assert.equal(result, undefined)
    assert.equal(fetchCalls.length, 2)
    const uploadHeaders = new Headers(fetchCalls[1].options.headers)
    assert.equal(uploadHeaders.get('x-csrf-token'), 'upload-csrf')
    assert.equal(uploadHeaders.has('content-type'), false)
    assert.equal(fetchCalls[1].options.body, formData)
  })

  it('throws ApiError and skips the write request when CSRF fetch fails', async () => {
    globalThis.fetch = async (url, options) => {
      fetchCalls.push({ url, options })
      return mockResponse({ status: 503, body: { error: 'Unavailable' } })
    }

    await assert.rejects(
      () => apiPost('/api/notes', { title: 'Blocked' }),
      (err) => {
        assert.ok(err instanceof ApiError)
        assert.equal(err.status, 503)
        assert.equal(err.message, 'Could not verify security token. Please try again.')
        return true
      }
    )

    assert.equal(fetchCalls.length, 1)
    assert.equal(fetchCalls[0].url, '/api/auth/csrf')
  })

  it('preserves server error/message in ApiError and dispatches unauthorized event only on protected 401s', async () => {
    let unauthorizedCount = 0
    globalThis.window.addEventListener('memoria:unauthorized', () => {
      unauthorizedCount += 1
    })

    globalThis.fetch = async (url) => {
      if (url === '/api/notes') {
        return mockResponse({ status: 401, body: { error: 'Session expired' } })
      }
      if (url === '/api/auth/login') {
        return mockResponse({ status: 401, body: { message: 'Invalid credentials' } })
      }
      if (url === '/api/auth/csrf') {
        return mockResponse({
          status: 200,
          body: { token: 't', headerName: 'X-CSRF-TOKEN', parameterName: '_csrf' },
        })
      }
      return mockResponse({ status: 400, body: { message: 'Validation failed' } })
    }

    await assert.rejects(
      () => apiGet('/api/notes'),
      (err) => err instanceof ApiError && err.status === 401 && err.message === 'Session expired'
    )
    assert.equal(unauthorizedCount, 1)

    await assert.rejects(
      () => apiPost('/api/auth/login', { email: 'a@b.com', password: 'wrong' }),
      (err) =>
        err instanceof ApiError && err.status === 401 && err.message === 'Invalid credentials'
    )
    assert.equal(unauthorizedCount, 1)

    await assert.rejects(
      () => apiGet('/api/reviewers'),
      (err) => err instanceof ApiError && err.status === 400 && err.message === 'Validation failed'
    )
    assert.equal(unauthorizedCount, 1)
  })

  it('apiPatch and apiDelete with JSON body attach CSRF token and preserve ApiError.data', async () => {
    globalThis.fetch = async (url, options) => {
      fetchCalls.push({ url, options })
      if (url === '/api/auth/csrf') {
        return mockResponse({
          status: 200,
          body: { token: 'csrf-patch', headerName: 'X-CSRF-TOKEN', parameterName: '_csrf' },
        })
      }
      if (url === '/api/workspaces/ws-1') {
        return mockResponse({
          status: 409,
          body: { error: 'Conflict', currentNote: { version: 3 } },
        })
      }
      return mockResponse({ status: 200, body: { ok: true } })
    }

    const patched = await apiPatch('/api/notifications', { id: 'n-1' })
    assert.deepEqual(patched, { ok: true })
    assert.equal(fetchCalls[1].options.method, 'PATCH')
    assert.equal(fetchCalls[1].options.body, JSON.stringify({ id: 'n-1' }))

    const deletedWithBody = await apiDelete('/api/share', { shareId: 's-1' })
    assert.deepEqual(deletedWithBody, { ok: true })
    assert.equal(fetchCalls[3].options.method, 'DELETE')
    assert.equal(fetchCalls[3].options.body, JSON.stringify({ shareId: 's-1' }))

    await assert.rejects(
      () => apiPatch('/api/workspaces/ws-1', { action: 'save-note' }),
      (err) =>
        err instanceof ApiError &&
        err.status === 409 &&
        err.data?.currentNote?.version === 3
    )
  })
})

