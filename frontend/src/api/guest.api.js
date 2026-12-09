/**
 * ============================================================================
 * FILE: src/api/guest.api.js
 * PURPOSE:
 *   Stateless REST API function for Guest Mode file extraction.
 *   Maps directly to `GuestController.java` (`/api/guest/extract`).
 * ============================================================================
 */

import { apiRequest } from './client'

/**
 * POST /api/guest/extract (multipart/form-data)
 * Extracts plain text from .md, .txt, .pdf, .docx, .pptx, or Memoria .json exports
 * without writing anything to an account.
 */
export function extractGuestFile(file) {
  const formData = new FormData()
  formData.append('file', file)
  return apiRequest('/api/guest/extract', {
    method: 'POST',
    body: formData,
  })
}
