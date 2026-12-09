/**
 * ============================================================================
 * FILE: src/lib/books/reader-state.js
 * PURPOSE:
 *   Shared Books utility/domain module for Reader State (visibleBookPages, bookmarkPage).
 * ============================================================================
 */
export function visibleBookPages(page, total, spread) {
    if (!total)
        return [];
    const current = Math.max(0, Math.min(total - 1, page));
    return spread && current > 0 && current + 1 < total ? [current, current + 1] : [current];
}
export function bookmarkPage(bookmark, chapters, total) {
    const start = bookmark.chapterId ? (chapters[bookmark.chapterId] ?? 1) - 1 : 0;
    return Math.max(0, Math.min(total - 1, start + bookmark.pageOffset));
}
