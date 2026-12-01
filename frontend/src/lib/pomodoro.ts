export type TimerMode = "focus" | "shortBreak" | "longBreak";
export interface TimerSettings { focus: number; shortBreak: number; longBreak: number; cyclesBeforeLong: number }

export const DEFAULT_SETTINGS: TimerSettings = { focus: 25, shortBreak: 5, longBreak: 15, cyclesBeforeLong: 4 };
export const MODE_LABELS: Record<TimerMode, string> = { focus: "Focus", shortBreak: "Short break", longBreak: "Long break" };
export const TIMER_MODES: TimerMode[] = ["focus", "shortBreak", "longBreak"];

export function clamp(value: unknown, minimum: number, maximum: number, fallback: number) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(maximum, Math.max(minimum, Math.round(number))) : fallback;
}

export function sanitizeSettings(value: Partial<Record<keyof TimerSettings, unknown>> | undefined): TimerSettings {
  return {
    focus: clamp(value?.focus, 1, 120, DEFAULT_SETTINGS.focus),
    shortBreak: clamp(value?.shortBreak, 1, 60, DEFAULT_SETTINGS.shortBreak),
    longBreak: clamp(value?.longBreak, 1, 90, DEFAULT_SETTINGS.longBreak),
    cyclesBeforeLong: clamp(value?.cyclesBeforeLong, 1, 12, DEFAULT_SETTINGS.cyclesBeforeLong),
  };
}

export function durationFor(mode: TimerMode, settings: TimerSettings) {
  return settings[mode] * 60;
}

/**
 * Work out the phase that follows `mode`. A finished focus session counts toward the long break;
 * a skipped one does not. Any break leads back to focus.
 */
export function nextPhase(mode: TimerMode, completedFocus: number, settings: TimerSettings, countFocus: boolean): { mode: TimerMode; completedFocus: number } {
  if (mode !== "focus") return { mode: "focus", completedFocus };
  if (!countFocus) return { mode: "shortBreak", completedFocus };
  const completed = completedFocus + 1;
  return { mode: completed % settings.cyclesBeforeLong === 0 ? "longBreak" : "shortBreak", completedFocus: completed };
}

export function formatClock(totalSeconds: number) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
