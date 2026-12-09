/** Feedback authors may remove only their own authenticated comments. */
export function canDeleteFeedback(viewerUserId, authorUserId) {
    return Boolean(viewerUserId && authorUserId && viewerUserId === authorUserId);
}
