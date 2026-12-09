/**
 * ============================================================================
 * FILE: src/api/flashcards.api.ts
 * PURPOSE:
 *   REST API functions for Flashcards, Spaced-Repetition Reviews, and Progress.
 *   Maps directly to Spring Boot's `FlashcardController.java` (`/api/flashcards/*`).
 * ============================================================================
 */

import { apiDelete, apiGet, apiPost, apiPut } from './client'
import type {
  Flashcard,
  FlashcardProgress,
  FlashcardRequest,
  FlashcardReviewResponse,
} from '@/types/api'

/**
 * GET /api/flashcards
 * Lists flashcards for the current user, optionally filtered by reviewer or due status.
 */
export function listFlashcards(
  options?: { reviewerId?: string; dueOnly?: boolean },
  signal?: AbortSignal,
): Promise<Flashcard[]> {
  const params = new URLSearchParams()
  if (options?.reviewerId) params.set('reviewerId', options.reviewerId)
  if (options?.dueOnly) params.set('dueOnly', 'true')
  const query = params.toString() ? `?${params.toString()}` : ''
  return apiGet<Flashcard[]>(`/api/flashcards${query}`, signal)
}

/**
 * GET /api/flashcards/progress
 * Returns aggregated spaced-repetition stats (total, due, learning, mastered, reviewsToday).
 */
export function getFlashcardProgress(signal?: AbortSignal): Promise<FlashcardProgress> {
  return apiGet<FlashcardProgress>('/api/flashcards/progress', signal)
}

/**
 * POST /api/flashcards
 * Creates a new front/back flashcard linked to a reviewer.
 */
export function createFlashcard(payload: FlashcardRequest): Promise<Flashcard> {
  return apiPost<Flashcard>('/api/flashcards', payload)
}

/**
 * PUT /api/flashcards/{id}
 * Updates a flashcard's front, back, or linked reviewer.
 */
export function updateFlashcard(id: string, payload: FlashcardRequest): Promise<Flashcard> {
  return apiPut<Flashcard>(`/api/flashcards/${id}`, payload)
}

/**
 * POST /api/flashcards/{id}/review
 * Records a spaced-repetition study rating (1 = Hard/Again ... 5 = Easy)
 * and updates the card's next scheduled review date in the database.
 */
export function reviewFlashcard(id: string, rating: number): Promise<FlashcardReviewResponse> {
  return apiPost<FlashcardReviewResponse>(`/api/flashcards/${id}/review`, { rating })
}

/**
 * DELETE /api/flashcards/{id}
 * Permanently deletes a flashcard.
 */
export function deleteFlashcard(id: string): Promise<void> {
  return apiDelete(`/api/flashcards/${id}`)
}
