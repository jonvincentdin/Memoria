/**
 * ============================================================================
 * FILE: src/lib/body-scroll-lock.js
 * PURPOSE:
 *   Shared utility/domain module for Body Scroll Lock (lockBodyScroll).
 * ============================================================================
 */
const locks = new WeakMap();
/** Nested readers and dialogs can close in either order without leaving scrolling locked. */
export function lockBodyScroll() {
    const body = document.body;
    const state = locks.get(body) ?? { count: 0, overflow: body.style.overflow };
    state.count++;
    locks.set(body, state);
    body.style.overflow = "hidden";
    let released = false;
    return () => {
        if (released)
            return;
        released = true;
        if (--state.count === 0) {
            body.style.overflow = state.overflow;
            locks.delete(body);
        }
    };
}
