/**
 * ============================================================================
 * FILE: src/api/quizzes.api.js
 * PURPOSE:
 *   REST API functions for Quizzes and Quiz Attempts.
 *   Maps directly to Spring Boot's:
 *   - `QuizController.java` (`/api/quizzes/*`)
 *   - `QuizAttemptController.java` (`/api/attempts/*`)
 * ============================================================================
 */

import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from './client'

/**
 * GET /api/quizzes
 * Lists all quizzes owned by the current user.
 */
export function listQuizzes(signal) {
  return apiGet('/api/quizzes', signal)
}

/**
 * POST /api/quizzes
 * Creates a new quiz linked to one or more reviewers.
 */
export function createQuiz(payload) {
  return apiPost('/api/quizzes', payload)
}

/**
 * PUT /api/quizzes/{id}
 * Updates quiz title, mode, settings, linked reviewers, and (if no attempts yet) questions.
 */
export function updateQuiz(id, payload) {
  return apiPut(`/api/quizzes/${id}`, payload)
}

/**
 * DELETE /api/quizzes/{id}
 * Deletes a quiz (backend rejects if it already has recorded attempts).
 */
export function deleteQuiz(id) {
  return apiDelete(`/api/quizzes/${id}`)
}

/**
 * GET /api/quizzes/{id}
 * Fetches one quiz with its full question metadata (supporting all 7 question types).
 */
export function getQuiz(id, signal) {
  return apiGet(`/api/quizzes/${id}`, signal)
}

/**
 * GET /api/quizzes/{id}/take
 * Fetches the student-facing quiz questions (answer keys are stripped by the backend).
 */
export function getQuizToTake(id, signal) {
  return apiGet(`/api/quizzes/${id}/take`, signal)
}

/**
 * POST /api/quizzes/{id}/attempts/start
 * Starts or resumes an in-progress attempt with server-enforced deadline for timed exams.
 */
export function startQuizAttempt(quizId, testMode = 'REVIEW') {
  return apiPost(`/api/quizzes/${quizId}/attempts/start`, { testMode })
}

/**
 * PATCH /api/quizzes/{id}/attempts/{attemptId}
 * Autosaves draft answers and flagged question IDs while an attempt is in progress.
 */
export function saveQuizAttemptDraft(quizId, attemptId, payload) {
  return apiPatch(`/api/quizzes/${quizId}/attempts/${attemptId}`, payload)
}

/**
 * POST /api/quizzes/{id}/attempts
 * Submits selected answers to the backend for server-side grading and saves the attempt.
 */
export function submitQuizAttempt(quizId, payload) {
  return apiPost(`/api/quizzes/${quizId}/attempts`, payload)
}

/**
 * GET /api/attempts
 * Lists the user's quiz attempt history, newest first.
 */
export function listAttempts(signal, options = {}) {
  const params = new URLSearchParams()
  if (options.quizId) params.set('quizId', options.quizId)
  if (options.includeInProgress) params.set('includeInProgress', 'true')
  const query = params.toString() ? `?${params.toString()}` : ''
  return apiGet(`/api/attempts${query}`, signal)
}

/**
 * GET /api/attempts/{id}
 * Fetches one saved quiz attempt including its JSON `answerDetails`.
 */
export function getAttempt(id, signal) {
  return apiGet(`/api/attempts/${id}`, signal)
}

/**
 * DELETE /api/attempts/{id}
 * Deletes a saved quiz attempt record.
 */
export function deleteAttempt(id) {
  return apiDelete(`/api/attempts/${id}`)
}
