/**
 * ============================================================================
 * FILE: src/api/notes.api.ts
 * PURPOSE:
 *   REST API functions for study notes CRUD, archiving, and file import.
 *   Maps directly to Spring Boot's `NoteController.java` (`/api/notes/*`).
 * ============================================================================
 */

import { apiDelete, apiGet, apiPost, apiPut, apiRequest } from './client'
import type { Note, NoteRequest } from '@/types/api'

/**
 * GET /api/notes?archived={boolean}
 * Fetches all active or archived notes belonging to the logged-in user.
 */
export function listNotes(archived = false, signal?: AbortSignal): Promise<Note[]> {
  return apiGet<Note[]>(`/api/notes?archived=${archived}`, signal)
}

/**
 * GET /api/notes/{id}
 * Fetches a single note by its ID.
 */
export function getNote(id: string, signal?: AbortSignal): Promise<Note> {
  return apiGet<Note>(`/api/notes/${id}`, signal)
}

/**
 * POST /api/notes
 * Creates a new note in the database and returns the saved Note record.
 */
export function createNote(payload: NoteRequest): Promise<Note> {
  return apiPost<Note>('/api/notes', payload)
}

/**
 * PUT /api/notes/{id}
 * Updates the title and content of an existing note.
 */
export function updateNote(id: string, payload: NoteRequest): Promise<Note> {
  return apiPut<Note>(`/api/notes/${id}`, payload)
}

/**
 * POST /api/notes/{id}/archive
 * Moves an active note to the archive.
 */
export function archiveNote(id: string): Promise<Note> {
  return apiPost<Note>(`/api/notes/${id}/archive`)
}

/**
 * POST /api/notes/{id}/restore
 * Restores an archived note back to the active list.
 */
export function restoreNote(id: string): Promise<Note> {
  return apiPost<Note>(`/api/notes/${id}/restore`)
}

/**
 * DELETE /api/notes/{id}
 * Permanently deletes a note (backend rejects if a reviewer still links to it).
 */
export function deleteNote(id: string): Promise<void> {
  return apiDelete(`/api/notes/${id}`)
}

/**
 * POST /api/notes/import (multipart/form-data)
 * Uploads a .md, .txt, .pdf, .docx, or .pptx file and extracts it into a note.
 */
export function importNoteFile(file: File, title?: string): Promise<Note> {
  const formData = new FormData()
  formData.append('file', file)
  if (title?.trim()) {
    formData.append('title', title.trim())
  }
  return apiRequest<Note>('/api/notes/import', {
    method: 'POST',
    body: formData,
  })
}
