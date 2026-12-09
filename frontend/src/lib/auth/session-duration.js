/**
 * ============================================================================
 * FILE: src/lib/auth/session-duration.js
 * PURPOSE:
 *   Shared Auth utility/domain module for Session Duration (STANDARD_SESSION_MAX_AGE_SECONDS, REMEMBERED_SESSION_MAX_AGE_SECONDS, sessionExpiresAt, isSessionExpired).
 * ============================================================================
 */
export const STANDARD_SESSION_MAX_AGE_SECONDS = 12 * 60 * 60;
export const REMEMBERED_SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
export function sessionExpiresAt(keepLoggedIn, now = Date.now()) {
    const durationSeconds = keepLoggedIn
        ? REMEMBERED_SESSION_MAX_AGE_SECONDS
        : STANDARD_SESSION_MAX_AGE_SECONDS;
    return now + durationSeconds * 1000;
}
export function isSessionExpired(expiresAt, now = Date.now()) {
    return typeof expiresAt === "number" && now >= expiresAt;
}
