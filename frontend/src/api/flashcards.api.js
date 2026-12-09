/**
 * ============================================================================
 * FILE: src/api/flashcards.api.js
 * PURPOSE:
 *   REST API functions for Flashcards, Spaced-Repetition Reviews, and Progress.
 *   Maps directly to Spring Boot's `FlashcardController.java` (`/api/flashcards/*`).
 * ============================================================================
 */

import { apiDelete, apiGet, apiPost, apiPut } from './client'

/**
 * GET /api/flashcards
 * Lists flashcards for the current user, optionally filtered by reviewer or due status.
 */
export function listFlashcards(options, signal) {
  const params = new URLSearchParams()
  if (options?.reviewerId) params.set('reviewerId', options.reviewerId)
  if (options?.dueOnly) params.set('dueOnly', 'true')
  const query = params.toString() ? `?${params.toString()}` : ''
  return apiGet(`/api/flashcards${query}`, signal)
}

/**
 * GET /api/flashcards/reviews
 * Lists the user's flashcard review history, newest first.
 */
export function listFlashcardReviews(signal, options = {}) {
  const params = new URLSearchParams()
  if (options.reviewerId) params.set('reviewerId', options.reviewerId)
  if (options.flashcardId) params.set('flashcardId', options.flashcardId)
  const query = params.toString() ? `?${params.toString()}` : ''
  return apiGet(`/api/flashcards/reviews${query}`, signal)
}

/**
 * GET /api/flashcards/progress
 * Returns aggregated spaced-repetition stats (total, due, learning, mastered, reviewsToday).
 */
export function getFlashcardProgress(signal) {
  return apiGet('/api/flashcards/progress', signal)
}

/**
 * POST /api/flashcards
 * Creates a new front/back flashcard linked to a reviewer.
 */
export function createFlashcard(payload) {
  return apiPost('/api/flashcards', payload)
}

/**
 * PUT /api/flashcards/{id}
 * Updates a flashcard's front, back, or linked reviewer.
 */
export function updateFlashcard(id, payload) {
  return apiPut(`/api/flashcards/${id}`, payload)
}

/**
 * POST /api/flashcards/{id}/review
 * Records a spaced-repetition study rating (1 = Hard/Again ... 5 = Easy)
 * and updates the card's next scheduled review date in the database.
 */
export function reviewFlashcard(id, rating) {
  return apiPost(`/api/flashcards/${id}/review`, { rating })
}

/**
 * DELETE /api/flashcards/{id}
 * Permanently deletes a flashcard.
 */
export function deleteFlashcard(id) {
  return apiDelete(`/api/flashcards/${id}`)
}
