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

/**
 * Safely extracts and parses a JSON array or object from AI text output,
 * stripping optional ```json ... ``` markdown fences if present.
 */
export function parseAiJson<T>(rawText: string): T {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()

  try {
    return JSON.parse(cleaned) as T
  } catch {
    // Fallback: locate the first '[' ... last ']' block
    const start = cleaned.indexOf('[')
    const end = cleaned.lastIndexOf(']')
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T
    }
    throw new Error('AI returned an unexpected format. Please try again.')
  }
}
