/**
 * ============================================================================
 * FILE: src/api/account.api.js
 * PURPOSE:
 *   REST API functions for account profile management, deletion, password
 *   recovery, and email verification.
 *   Maps directly to `AccountController.java` (`/api/account`) and
 *   `AccountRecoveryController.java` (`/api/auth/*`).
 * ============================================================================
 */

import { apiDelete, apiGet, apiPatch, apiPost } from './client'

/**
 * PATCH /api/account
 * Updates user name, email, and/or password (requires currentPassword when changing email or password).
 */
export function updateAccount(payload) {
  return apiPatch('/api/account', payload)
}

/**
 * DELETE /api/account
 * Permanently deletes the signed-in user's account and all owned data after verifying password.
 */
export function deleteAccount(password) {
  return apiDelete('/api/account', { password })
}

/**
 * GET /api/auth/email-status
 * Checks whether SMTP email delivery is configured on the Spring Boot server.
 */
export function getEmailStatus(signal) {
  return apiGet('/api/auth/email-status', signal)
}

/**
 * POST /api/auth/forgot-password
 * Requests a password reset email for the specified address.
 */
export function requestPasswordReset(email) {
  return apiPost('/api/auth/forgot-password', { email })
}

/**
 * POST /api/auth/reset-password
 * Completes a password reset using a recovery token and new password.
 */
export function resetPassword(token, password) {
  return apiPost('/api/auth/reset-password', { token, password })
}

/**
 * POST /api/auth/verify-email
 * Verifies an email address using a 6-digit verification code.
 */
export function verifyEmail(email, code) {
  return apiPost('/api/auth/verify-email', { email, code })
}

/**
 * POST /api/auth/resend-verification
 * Resends the email verification code.
 */
export function resendVerification(email) {
  return apiPost('/api/auth/resend-verification', { email })
}
