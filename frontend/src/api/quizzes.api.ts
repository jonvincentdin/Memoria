/**
 * ============================================================================
 * FILE: src/api/quizzes.api.ts
 * PURPOSE:
 *   REST API functions for Quizzes and Quiz Attempts.
 *   Maps directly to Spring Boot's:
 *   - `QuizController.java` (`/api/quizzes/*`)
 *   - `QuizAttemptController.java` (`/api/attempts/*`)
 * ============================================================================
 */

import { apiDelete, apiGet, apiPost } from './client'
import type {
  AttemptSubmissionRequest,
  Quiz,
  QuizAttempt,
  QuizRequest,
  QuizTakeResponse,
} from '@/types/api'

/**
 * GET /api/quizzes
 * Lists all quizzes owned by the current user.
 */
export function listQuizzes(signal?: AbortSignal): Promise<Quiz[]> {
  return apiGet<Quiz[]>('/api/quizzes', signal)
}

/**
 * POST /api/quizzes
 * Creates a new multiple-choice quiz linked to one or more reviewers.
 */
export function createQuiz(payload: QuizRequest): Promise<Quiz> {
  return apiPost<Quiz>('/api/quizzes', payload)
}

/**
 * DELETE /api/quizzes/{id}
 * Deletes a quiz (backend rejects if it already has recorded attempts).
 */
export function deleteQuiz(id: string): Promise<void> {
  return apiDelete(`/api/quizzes/${id}`)
}

/**
 * GET /api/quizzes/{id}
 * Fetches one quiz with its full question metadata (supporting multiple-choice,
 * true/false, and short-answer question types).
 */
export function getQuiz(id: string, signal?: AbortSignal): Promise<Quiz> {
  return apiGet<Quiz>(`/api/quizzes/${id}`, signal)
}

/**
 * GET /api/quizzes/{id}/take
 * Fetches the student-facing quiz questions (answer keys are stripped by the backend).
 */
export function getQuizToTake(id: string, signal?: AbortSignal): Promise<QuizTakeResponse> {
  return apiGet<QuizTakeResponse>(`/api/quizzes/${id}/take`, signal)
}

/**
 * POST /api/quizzes/{id}/attempts
 * Submits selected answers to the backend for server-side grading and saves the attempt.
 */
export function submitQuizAttempt(
  quizId: string,
  payload: AttemptSubmissionRequest,
): Promise<QuizAttempt> {
  return apiPost<QuizAttempt>(`/api/quizzes/${quizId}/attempts`, payload)
}

/**
 * GET /api/attempts
 * Lists the user's quiz attempt history, newest first.
 */
export function listAttempts(signal?: AbortSignal): Promise<QuizAttempt[]> {
  return apiGet<QuizAttempt[]>('/api/attempts', signal)
}

/**
 * GET /api/attempts/{id}
 * Fetches one saved quiz attempt including its JSON `answerDetails`.
 */
export function getAttempt(id: string, signal?: AbortSignal): Promise<QuizAttempt> {
  return apiGet<QuizAttempt>(`/api/attempts/${id}`, signal)
}

/**
 * DELETE /api/attempts/{id}
 * Deletes a saved quiz attempt record.
 */
export function deleteAttempt(id: string): Promise<void> {
  return apiDelete(`/api/attempts/${id}`)
}
