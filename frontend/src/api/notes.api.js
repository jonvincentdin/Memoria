/**
 * ============================================================================
 * FILE: src/api/notes.api.js
 * PURPOSE:
 *   REST API functions for study notes CRUD, archiving, and file import.
 *   Maps directly to Spring Boot's `NoteController.java` (`/api/notes/*`).
 * ============================================================================
 */

import { apiDelete, apiGet, apiPost, apiPut, apiRequest } from './client'

/**
 * GET /api/notes?archived={boolean}
 * Fetches all active or archived notes belonging to the logged-in user.
 */
export function listNotes(archived = false, signal) {
  return apiGet(`/api/notes?archived=${archived}`, signal)
}

/**
 * GET /api/notes/{id}
 * Fetches a single note by its ID.
 */
export function getNote(id, signal) {
  return apiGet(`/api/notes/${id}`, signal)
}

/**
 * POST /api/notes
 * Creates a new note in the database and returns the saved Note record.
 */
export function createNote(payload) {
  return apiPost('/api/notes', payload)
}

/**
 * PUT /api/notes/{id}
 * Updates the title and content of an existing note.
 */
export function updateNote(id, payload) {
  return apiPut(`/api/notes/${id}`, payload)
}

/**
 * POST /api/notes/{id}/archive
 * Moves an active note to the archive.
 */
export function archiveNote(id) {
  return apiPost(`/api/notes/${id}/archive`)
}

/**
 * POST /api/notes/{id}/restore
 * Restores an archived note back to the active list.
 */
export function restoreNote(id) {
  return apiPost(`/api/notes/${id}/restore`)
}

/**
 * DELETE /api/notes/{id}
 * Permanently deletes a note (backend rejects if a reviewer still links to it).
 */
export function deleteNote(id) {
  return apiDelete(`/api/notes/${id}`)
}

/**
 * POST /api/notes/import (multipart/form-data)
 * Uploads a .md, .txt, .pdf, .docx, or .pptx file and extracts it into a note.
 */
export function importNoteFile(file, title) {
  const formData = new FormData()
  formData.append('file', file)
  if (title?.trim()) {
    formData.append('title', title.trim())
  }
  return apiRequest('/api/notes/import', {
    method: 'POST',
    body: formData,
  })
}
