/**
 * ============================================================================
 * FILE: src/lib/feedback-permissions.js
 * PURPOSE:
 *   Shared utility/domain module for Feedback Permissions (canDeleteFeedback).
 * ============================================================================
 */
/** Feedback authors may remove only their own authenticated comments. */
export function canDeleteFeedback(viewerUserId, authorUserId) {
    return Boolean(viewerUserId && authorUserId && viewerUserId === authorUserId);
}
