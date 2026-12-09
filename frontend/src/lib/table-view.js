/**
 * ============================================================================
 * FILE: src/lib/table-view.js
 * PURPOSE:
 *   Shared utility/domain module for Table View (TABLE_VIEW_STORAGE_KEY, isTableView, readDefaultTableView, saveDefaultTableView).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - State Management   : browser storage persistence
 * ============================================================================
 */
export const TABLE_VIEW_STORAGE_KEY = "memora-default-table-view";
export function isTableView(value) {
    return value === "scroll" || value === "fit";
}
export function readDefaultTableView() {
    if (typeof window === "undefined")
        return "scroll";
    try {
        const stored = window.localStorage.getItem(TABLE_VIEW_STORAGE_KEY);
        return isTableView(stored) ? stored : "scroll";
    }
    catch {
        return "scroll";
    }
}
export function saveDefaultTableView(view) {
    try {
        window.localStorage.setItem(TABLE_VIEW_STORAGE_KEY, view);
        return true;
    }
    catch {
        return false;
    }
}
