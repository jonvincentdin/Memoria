/**
 * ============================================================================
 * FILE: src/lib/diagrams/history.js
 * PURPOSE:
 *   Shared Diagrams utility/domain module for History (initialHistory, commitHistory, undoHistory, redoHistory).
 * ============================================================================
 */
export const initialHistory = (present) => ({ past: [], present, future: [] });
export function commitHistory(history, next) { return JSON.stringify(history.present) === JSON.stringify(next) ? history : { past: [...history.past.slice(-199), history.present], present: next, future: [] }; }
export function undoHistory(h) { return h.past.length ? { past: h.past.slice(0, -1), present: h.past.at(-1), future: [h.present, ...h.future] } : h; }
export function redoHistory(h) { return h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h; }
