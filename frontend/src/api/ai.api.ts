/**
 * ============================================================================
 * FILE: src/api/ai.api.ts
 * PURPOSE:
 *   REST API functions for Memoria's AI study-material generator.
 *   Maps directly to Spring Boot's `AiController.java` (`/api/ai/*`).
 * ============================================================================
 */

import { apiGet, apiPost } from './client'

export interface AiStatusResponse {
  systemAvailable: boolean
  personalAvailable: boolean
  defaults: Record<string, string>
}

export interface AiGeneratedResponse {
  text: string
  source: string
  provider: string
  model: string
}

/**
 * GET /api/ai/status
 * Checks whether the server's configured AI provider (e.g. Gemini) is available.
 */
export function getAiStatus(signal?: AbortSignal): Promise<AiStatusResponse> {
  return apiGet<AiStatusResponse>('/api/ai/status', signal)
}

/**
 * POST /api/ai/general
 * Sends a prompt to Spring Boot's configured AI provider and returns the generated text.
 */
export function generateWithAi(prompt: string, source: 'system' | 'personal' = 'system'): Promise<AiGeneratedResponse> {
  return apiPost<AiGeneratedResponse>('/api/ai/general', { prompt, source })
}
