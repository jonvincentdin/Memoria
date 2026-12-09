/**
 * ============================================================================
 * FILE: src/api/workspaces.api.js
 * PURPOSE:
 *   REST API functions for 3-day collaborative Shared Workspaces with ETag
 *   polling (`304 Not Modified`) and optimistic-lock note saves (`409` conflict).
 *   Maps directly to `WorkspaceController.java` (`/api/workspaces/*`).
 * ============================================================================
 */

import { ApiError, apiDelete, apiGet, apiPatch, apiPost } from './client'

/**
 * GET /api/workspaces
 * Lists active (non-expired) workspaces owned by or shared with the current user.
 */
export function listWorkspaces(signal) {
  return apiGet('/api/workspaces', signal)
}

/**
 * POST /api/workspaces
 * Creates a new 3-day workspace and returns `{ id }`.
 */
export function createWorkspace(title) {
  return apiPost('/api/workspaces', { title })
}

/**
 * GET /api/workspaces/{id}
 * Polls workspace state using `If-None-Match` ETag; returns `{ notModified: true }`
 * on HTTP 304, or `{ notModified: false, etag, data }` on HTTP 200.
 */
export async function getWorkspace(id, { etag, signal } = {}) {
  const headers = { Accept: 'application/json' }
  if (etag) {
    headers['If-None-Match'] = etag
  }

  const response = await fetch(`/api/workspaces/${encodeURIComponent(id)}`, {
    method: 'GET',
    credentials: 'include',
    headers,
    signal,
  })

  if (response.status === 304) {
    return { notModified: true }
  }

  const rawText = await response.text()
  const isJson = response.headers.get('content-type')?.includes('application/json')
  const parsed = rawText ? (isJson ? JSON.parse(rawText) : { error: rawText }) : undefined

  if (!response.ok) {
    if (response.status === 401) {
      window.dispatchEvent(new Event('memoria:unauthorized'))
    }
    const message =
      parsed && typeof parsed === 'object' && ('error' in parsed || 'message' in parsed)
        ? String(parsed.error || parsed.message)
        : `Request failed with status ${response.status}`
    throw new ApiError(message, response.status, parsed && typeof parsed === 'object' ? parsed : null)
  }

  return {
    notModified: false,
    etag: response.headers.get('etag'),
    data: parsed,
  }
}

/**
 * PATCH /api/workspaces/{id}
 * Performs a workspace action: `rename`, `add-note`, `save-note`, `delete-note`, `invite`, `revoke`.
 */
export function patchWorkspace(id, actionPayload) {
  return apiPatch(`/api/workspaces/${encodeURIComponent(id)}`, actionPayload)
}

/**
 * DELETE /api/workspaces/{id}
 * Deletes a workspace (owner only).
 */
export function deleteWorkspace(id) {
  return apiDelete(`/api/workspaces/${encodeURIComponent(id)}`)
}
