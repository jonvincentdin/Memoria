/**
 * ============================================================================
 * FILE: src/api/reviewers.api.ts
 * PURPOSE:
 *   REST API functions for Reviewers (study guides linked to Notes).
 *   Maps directly to Spring Boot's `ReviewerController.java` (`/api/reviewers/*`).
 * ============================================================================
 */

import { apiDelete, apiGet, apiPost, apiPut } from './client'
import type { Reviewer, ReviewerRequest } from '@/types/api'

/**
 * GET /api/reviewers
 * Lists all reviewers owned by the current user, newest first.
 */
export function listReviewers(signal?: AbortSignal): Promise<Reviewer[]> {
  return apiGet<Reviewer[]>('/api/reviewers', signal)
}

/**
 * GET /api/reviewers/{id}
 * Fetches one reviewer along with its linked notes.
 */
export function getReviewer(id: string, signal?: AbortSignal): Promise<Reviewer> {
  return apiGet<Reviewer>(`/api/reviewers/${id}`, signal)
}

/**
 * POST /api/reviewers
 * Creates a new reviewer linked to one or more note IDs.
 */
export function createReviewer(payload: ReviewerRequest): Promise<Reviewer> {
  return apiPost<Reviewer>('/api/reviewers', payload)
}

/**
 * PUT /api/reviewers/{id}
 * Updates a reviewer's title, style, content, and linked note IDs.
 */
export function updateReviewer(id: string, payload: ReviewerRequest): Promise<Reviewer> {
  return apiPut<Reviewer>(`/api/reviewers/${id}`, payload)
}

/**
 * DELETE /api/reviewers/{id}
 * Permanently deletes a reviewer (backend rejects if a quiz depends on it).
 */
export function deleteReviewer(id: string): Promise<void> {
  return apiDelete(`/api/reviewers/${id}`)
}
