/**
 * ============================================================================
 * FILE: src/api/notifications.api.js
 * PURPOSE:
 *   REST API functions for in-app notifications and unread badge counts.
 *   Maps directly to `NotificationController.java` (`/api/notifications`).
 * ============================================================================
 */

import { apiGet, apiPatch } from './client'

/**
 * GET /api/notifications
 * Returns `{ notifications: [...], unreadCount: number }`.
 */
export function listNotifications(signal) {
  return apiGet('/api/notifications', signal)
}

/**
 * PATCH /api/notifications
 * Marks one notification (by `id`) or all unread notifications (omit `id`) as read.
 */
export function markNotificationRead(id) {
  return apiPatch('/api/notifications', id ? { id } : {})
}
