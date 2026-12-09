/**
 * ============================================================================
 * FILE: src/api/ai.api.js
 * PURPOSE:
 *   REST API functions for Memoria's AI study-material generator.
 *   Maps directly to Spring Boot's `AiController.java` (`/api/ai/*`).
 * ============================================================================
 */

import { apiDelete, apiGet, apiPost } from './client'

/**
 * GET /api/ai/status
 * Checks whether the server's configured AI provider (e.g. Gemini) is available
 * and whether personal BYOK key encryption is configured.
 */
export function getAiStatus(signal) {
  return apiGet('/api/ai/status', signal)
}

/**
 * GET /api/ai/connections
 * Lists the user's saved personal AI provider connections (masked key hints).
 */
export function listAiConnections(signal) {
  return apiGet('/api/ai/connections', signal)
}

/**
 * POST /api/ai/connections
 * Saves an encrypted personal AI API key (`OPENAI`, `ANTHROPIC`, or `GEMINI`).
 */
export function addAiConnection(payload) {
  return apiPost('/api/ai/connections', payload)
}

/**
 * DELETE /api/ai/connections?id=...
 * Removes a saved personal AI key by ID.
 */
export function deleteAiConnection(id) {
  const params = new URLSearchParams({ id })
  return apiDelete(`/api/ai/connections?${params.toString()}`)
}

/**
 * POST /api/ai/general
 * Sends a prompt to Spring Boot's configured AI provider (`system` or `personal`).
 */
export function generateWithAi(prompt, source = 'system') {
  return apiPost('/api/ai/general', { prompt, source })
}

/**
 * Safely extracts and parses a JSON array or object from AI text output,
 * stripping optional ```json ... ``` markdown fences if present.
 */
export function parseAiJson(rawText) {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()

  try {
    return JSON.parse(cleaned)
  } catch {
    // Fallback: locate the first '[' ... last ']' block
    const start = cleaned.indexOf('[')
    const end = cleaned.lastIndexOf(']')
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1))
    }
    throw new Error('AI returned an unexpected format. Please try again.')
  }
}
