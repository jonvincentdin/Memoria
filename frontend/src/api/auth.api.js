/**
 * ============================================================================
 * FILE: src/api/auth.api.js
 * PURPOSE:
 *   REST API functions for authentication and session management.
 *   Maps directly to Spring Boot's `AuthController.java` (`/api/auth/*`)
 *   and `SecurityConfig.java` (`/api/auth/logout`).
 * ============================================================================
 */

import { apiGet, apiPost } from './client'

/**
 * GET /api/auth/me
 * Checks if the browser has an active HTTP session and returns the current user.
 */
export function getCurrentUser() {
  return apiGet('/api/auth/me')
}

/**
 * POST /api/auth/login
 * Authenticates email + password and sets the `JSESSIONID` HTTP-only cookie.
 */
export function loginUser(payload) {
  return apiPost('/api/auth/login', payload)
}

/**
 * POST /api/auth/register
 * Creates a new user account in PostgreSQL and immediately starts a session.
 */
export function registerUser(payload) {
  return apiPost('/api/auth/register', payload)
}

/**
 * POST /api/auth/logout
 * Invalidates the server session and deletes the `JSESSIONID` cookie.
 */
export function logoutUser() {
  return apiPost('/api/auth/logout')
}
