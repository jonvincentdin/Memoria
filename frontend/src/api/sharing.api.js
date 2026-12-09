/**
 * ============================================================================
 * FILE: src/api/sharing.api.js
 * PURPOSE:
 *   REST API functions for direct resource shares, view-only public links,
 *   Book publishing/members, and public anonymous reader endpoints.
 *   Maps directly to `SharingController.java`.
 * ============================================================================
 */

import { apiDelete, apiGet, apiPatch, apiPost } from './client'

/**
 * GET /api/share?resourceType=...&resourceId=...
 * Lists users with direct VIEW/EDIT access to an owned resource.
 */
export function listShares(resourceType, resourceId, signal) {
  const params = new URLSearchParams({ resourceType, resourceId })
  return apiGet(`/api/share?${params.toString()}`, signal)
}

/**
 * POST /api/share
 * Grants VIEW or EDIT access to another Memoria user by email.
 */
export function grantShare({ resourceType, resourceId, granteeEmail, permission }) {
  return apiPost('/api/share', { resourceType, resourceId, granteeEmail, permission })
}

/**
 * DELETE /api/share
 * Revokes a user's direct access to an owned resource.
 */
export function revokeShare({ resourceType, resourceId, shareId }) {
  return apiDelete('/api/share', { resourceType, resourceId, shareId })
}

/**
 * GET /api/share/public?resourceType=...&resourceId=...
 * Fetches the current view-only public link URL (or `{ url: null }`).
 */
export function getPublicLink(resourceType, resourceId, signal) {
  const params = new URLSearchParams({ resourceType, resourceId })
  return apiGet(`/api/share/public?${params.toString()}`, signal)
}

/**
 * POST /api/share/public
 * Creates (or retrieves) a public view-only link for an owned resource.
 */
export function createPublicLink({ resourceType, resourceId }) {
  return apiPost('/api/share/public', { resourceType, resourceId })
}

/**
 * DELETE /api/share/public
 * Disables the public link for an owned resource.
 */
export function deletePublicLink({ resourceType, resourceId }) {
  return apiDelete('/api/share/public', { resourceType, resourceId })
}

/**
 * GET /api/share/access?resourceType=...&resourceId=...
 * Returns the caller's effective permission (`OWNER`, `EDIT`, `VIEW`, or `NONE`).
 */
export function getShareAccess(resourceType, resourceId, signal) {
  const params = new URLSearchParams({ resourceType, resourceId })
  return apiGet(`/api/share/access?${params.toString()}`, signal)
}

/**
 * GET /api/share/incoming
 * Returns `{ shares: [...], books: [...] }` shared with the signed-in user.
 */
export function listIncomingShares(signal) {
  return apiGet('/api/share/incoming', signal)
}

/**
 * GET /api/users/search?q=...
 * Exact-email user lookup for invite autocomplete.
 */
export function searchUserByEmail(q, signal) {
  const params = new URLSearchParams({ q })
  return apiGet(`/api/users/search?${params.toString()}`, signal)
}

/**
 * GET /api/share/books/{bookId}
 * Loads publishing and member state for a Book.
 */
export function getBookSharing(bookId, signal) {
  return apiGet(`/api/share/books/${encodeURIComponent(bookId)}`, signal)
}

/**
 * PATCH /api/share/books/{bookId}
 * Updates Book public link settings (isPublished, password, expiresAt, allowExport).
 */
export function updateBookSharing(bookId, changes) {
  return apiPatch(`/api/share/books/${encodeURIComponent(bookId)}`, changes)
}

/**
 * DELETE /api/share/books/{bookId}
 * Removes Book sharing metadata when deleting a Book.
 */
export function deleteBookSharing(bookId) {
  return apiDelete(`/api/share/books/${encodeURIComponent(bookId)}`)
}

/**
 * POST /api/share/books/{bookId}/members
 * Invites a viewer member to a Book by email.
 */
export function addBookMember(bookId, payload) {
  return apiPost(`/api/share/books/${encodeURIComponent(bookId)}/members`, payload)
}

/**
 * PATCH /api/share/books/{bookId}/members
 * Updates a Book member's settings.
 */
export function updateBookMember(bookId, payload) {
  return apiPatch(`/api/share/books/${encodeURIComponent(bookId)}/members`, payload)
}

/**
 * DELETE /api/share/books/{bookId}/members?memberId=...
 * Removes a viewer member from a Book.
 */
export function removeBookMember(bookId, memberId) {
  const params = new URLSearchParams({ memberId })
  return apiDelete(`/api/share/books/${encodeURIComponent(bookId)}/members?${params.toString()}`)
}

/**
 * GET /api/public/s/{token}
 * Loads a publicly shared Note, Reviewer, or Quiz without requiring login.
 */
export function getPublicResource(token, signal) {
  return apiGet(`/api/public/s/${encodeURIComponent(token)}`, signal)
}

/**
 * GET /api/public/books/{slug}
 * Loads a published Book (handles 403 `passwordRequired` gracefully).
 */
export async function getPublicBook(slug, signal) {
  try {
    return await apiGet(`/api/public/books/${encodeURIComponent(slug)}`, signal)
  } catch (err) {
    if (err?.status === 403 && err.data?.passwordRequired) {
      return err.data
    }
    throw err
  }
}

/**
 * POST /api/public/books/{slug}/unlock
 * Unlocks a password-protected Book in the visitor's browser session.
 */
export function unlockPublicBook(slug, password) {
  return apiPost(`/api/public/books/${encodeURIComponent(slug)}/unlock`, { password })
}
