/**
 * ============================================================================
 * FILE: src/api/revisions.api.js
 * PURPOSE:
 *   REST API functions for Note and Reviewer revision snapshots and restoration.
 *   Maps directly to `ResourceRevisionController.java` (`/api/revisions`).
 * ============================================================================
 */

import { apiGet, apiPost } from './client'

/**
 * GET /api/revisions?resourceType=...&resourceId=...
 * Lists saved revision snapshots for an owned Note or Reviewer, newest first.
 */
export function listRevisions(resourceType, resourceId, signal) {
  const params = new URLSearchParams({ resourceType, resourceId })
  return apiGet(`/api/revisions?${params.toString()}`, signal)
}

/**
 * POST /api/revisions
 * Restores a saved snapshot back onto its owned Note or Reviewer.
 */
export function restoreRevision(revisionId) {
  return apiPost('/api/revisions', { revisionId })
}
