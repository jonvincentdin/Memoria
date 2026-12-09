/**
 * ============================================================================
 * FILE: src/api/auth.api.ts
 * PURPOSE:
 *   REST API functions for authentication and session management.
 *   Maps directly to Spring Boot's `AuthController.java` (`/api/auth/*`)
 *   and `SecurityConfig.java` (`/api/auth/logout`).
 * ============================================================================
 */

import { apiGet, apiPost } from './client'
import type { LoginRequest, RegisterRequest, UserProfile } from '@/types/api'

/**
 * GET /api/auth/me
 * Checks if the browser has an active HTTP session and returns the current user.
 */
export function getCurrentUser(): Promise<UserProfile> {
  return apiGet<UserProfile>('/api/auth/me')
}

/**
 * POST /api/auth/login
 * Authenticates email + password and sets the `JSESSIONID` HTTP-only cookie.
 */
export function loginUser(payload: LoginRequest): Promise<UserProfile> {
  return apiPost<UserProfile>('/api/auth/login', payload)
}

/**
 * POST /api/auth/register
 * Creates a new user account in PostgreSQL and immediately starts a session.
 */
export function registerUser(payload: RegisterRequest): Promise<UserProfile> {
  return apiPost<UserProfile>('/api/auth/register', payload)
}

/**
 * POST /api/auth/logout
 * Invalidates the server session and deletes the `JSESSIONID` cookie.
 */
export function logoutUser(): Promise<{ message: string }> {
  return apiPost<{ message: string }>('/api/auth/logout')
}
