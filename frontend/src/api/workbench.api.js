/**
 * ============================================================================
 * FILE: src/api/workbench.api.js
 * PURPOSE:
 *   REST API functions for owner-scoped JSON workbench documents (user settings,
 *   favorites/tags metadata, custom tags, books/notebooks, Pomodoro sessions).
 *   Maps directly to Spring Boot's `WorkbenchController.java` (`/api/workbench/*`).
 * ============================================================================
 */

import { apiDelete, apiGet, apiPost, apiPut } from './client'

/**
 * GET /api/workbench/{kind}
 * Lists all saved documents of the specified kind for the current user.
 */
export function listWorkbench(kind, signal) {
  return apiGet(`/api/workbench/${encodeURIComponent(kind)}`, signal)
}

/**
 * POST /api/workbench/{kind}
 * Creates a new workbench document of the specified kind.
 */
export function createWorkbench(kind, data) {
  return apiPost(`/api/workbench/${encodeURIComponent(kind)}`, data)
}

/**
 * PUT /api/workbench/{kind}/{id}
 * Updates an existing workbench document by ID.
 */
export function updateWorkbench(kind, id, data) {
  return apiPut(`/api/workbench/${encodeURIComponent(kind)}/${encodeURIComponent(id)}`, data)
}

/**
 * DELETE /api/workbench/{kind}/{id}
 * Permanently deletes a workbench document by ID.
 */
export function deleteWorkbench(kind, id) {
  return apiDelete(`/api/workbench/${encodeURIComponent(kind)}/${encodeURIComponent(id)}`)
}
