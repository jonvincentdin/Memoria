/**
 * ============================================================================
 * FILE: src/lib/pomodoro.js
 * PURPOSE:
 *   Shared utility/domain module for Pomodoro (DEFAULT_SETTINGS, MODE_LABELS, TIMER_MODES, clamp, sanitizeSettings, durationFor).
 * ============================================================================
 */
export const DEFAULT_SETTINGS = { focus: 25, shortBreak: 5, longBreak: 15, cyclesBeforeLong: 4 };
export const MODE_LABELS = { focus: "Focus", shortBreak: "Short break", longBreak: "Long break" };
export const TIMER_MODES = ["focus", "shortBreak", "longBreak"];
export function clamp(value, minimum, maximum, fallback) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(maximum, Math.max(minimum, Math.round(number))) : fallback;
}
export function sanitizeSettings(value) {
    return {
        focus: clamp(value?.focus, 1, 120, DEFAULT_SETTINGS.focus),
        shortBreak: clamp(value?.shortBreak, 1, 60, DEFAULT_SETTINGS.shortBreak),
        longBreak: clamp(value?.longBreak, 1, 90, DEFAULT_SETTINGS.longBreak),
        cyclesBeforeLong: clamp(value?.cyclesBeforeLong, 1, 12, DEFAULT_SETTINGS.cyclesBeforeLong),
    };
}
export function durationFor(mode, settings) {
    return settings[mode] * 60;
}
/**
 * Work out the phase that follows `mode`. A finished focus session counts toward the long break;
 * a skipped one does not. Any break leads back to focus.
 */
export function nextPhase(mode, completedFocus, settings, countFocus) {
    if (mode !== "focus")
        return { mode: "focus", completedFocus };
    if (!countFocus)
        return { mode: "shortBreak", completedFocus };
    const completed = completedFocus + 1;
    return { mode: completed % settings.cyclesBeforeLong === 0 ? "longBreak" : "shortBreak", completedFocus: completed };
}
export function formatClock(totalSeconds) {
    const seconds = Math.max(0, Math.floor(totalSeconds));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
