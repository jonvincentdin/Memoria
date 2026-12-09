/**
 * ============================================================================
 * FILE: src/components/study/PomodoroTimer.jsx
 * PURPOSE:
 *   Persistent floating Focus / Short Break / Long Break widget pinned to the
 *   lower-right corner of authenticated screens inside `AppLayout`.
 *   Collapses to a compact pill (mode icon, live countdown, quick Play/Pause,
 *   and Expand button) and expands upward into the full Pomodoro timer card,
 *   saving completed focus sessions to `/api/workbench/studySession`.
 *
 * REACT CONCEPTS USED:
 *   - useState / useEffect : Tracks timer countdown across route changes inside AppLayout.
 *   - useToast()           : Announces completed focus/break intervals.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - POST /api/workbench/studySession -> WorkbenchController.create()
 * ============================================================================
 */

import { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp, Coffee, Pause, Play, RotateCcw, Timer } from 'lucide-react'
import { createWorkbench } from '@/api/workbench.api'
import { useToast } from '@/context/ToastContext'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/format'

const PRESETS = {
  FOCUS: { label: 'Focus', minutes: 25 },
  SHORT_BREAK: { label: 'Short', minutes: 5 },
  LONG_BREAK: { label: 'Long', minutes: 15 },
}

/**
 * Renders the persistent lower-right expandable Pomodoro timer widget.
 */
export function PomodoroTimer() {
  const { showToast } = useToast()
  const [expanded, setExpanded] = useState(false)
  const [mode, setMode] = useState('FOCUS')
  const [durations, setDurations] = useState({ FOCUS: 25, SHORT_BREAK: 5, LONG_BREAK: 15 })
  const [secondsLeft, setSecondsLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const [sessionLabel, setSessionLabel] = useState('')

  useEffect(() => {
    if (!running) return
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false)
          if (mode === 'FOCUS') {
            const mins = durations.FOCUS
            void createWorkbench('studySession', {
              mode: 'POMODORO',
              durationMinutes: mins,
              label: sessionLabel.trim() || 'Focus session',
              completedAt: new Date().toISOString(),
            })
              .then(() => {
                showToast(`Logged ${mins}-minute focus session!`, 'success')
                window.dispatchEvent(new Event('memoria:study-session-logged'))
              })
              .catch(() => {})
          } else {
            showToast(`${PRESETS[mode].label} break complete!`, 'info')
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [running, mode, durations.FOCUS, sessionLabel, showToast])

  function switchMode(nextMode) {
    setRunning(false)
    setMode(nextMode)
    setSecondsLeft((durations[nextMode] || PRESETS[nextMode].minutes) * 60)
  }

  function handleReset() {
    setRunning(false)
    setSecondsLeft((durations[mode] || PRESETS[mode].minutes) * 60)
  }

  function handleDurationChange(nextMins) {
    const clamped = Math.max(1, Math.min(120, Number(nextMins) || 25))
    setDurations((prev) => ({ ...prev, [mode]: clamped }))
    if (!running) setSecondsLeft(clamped * 60)
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const ss = String(secondsLeft % 60).padStart(2, '0')
  const ModeIcon = mode === 'FOCUS' ? Timer : Coffee

  return (
    <aside
      aria-label="Pomodoro Timer"
      className="fixed bottom-24 right-4 z-40 flex flex-col items-end gap-2.5 md:bottom-6 md:right-6"
    >
      {/* Expanded Upward Card */}
      {expanded && (
        <div className="w-[340px] max-w-[calc(100vw-2rem)] rounded-[28px] border border-line bg-surface/95 p-5 shadow-sheet backdrop-blur-xl animate-modal-enter space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ModeIcon className="h-4 w-4 text-action" />
              <span className="text-[15px] font-semibold text-ink">Pomodoro Timer</span>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Collapse timer"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-surfaceMuted text-inkSoft hover:text-ink"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>

          <div className="flex rounded-full bg-surfaceMuted p-1">
            {Object.entries(PRESETS).map(([key, item]) => (
              <button
                key={key}
                type="button"
                onClick={() => switchMode(key)}
                className={cn(
                  'flex-1 rounded-full py-1 text-[12px] font-medium transition-colors',
                  mode === key ? 'bg-surface text-ink shadow-sm' : 'text-inkSoft hover:text-ink',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="py-2 text-center">
            <p className="font-display text-[48px] leading-none tracking-[-0.04em] text-ink tabular-nums">
              {mm}:{ss}
            </p>
            <p className="mt-1.5 text-[12px] text-inkSoft">
              {mode === 'FOCUS'
                ? 'Completed focus blocks save to Progress.'
                : 'Take a quick breather.'}
            </p>
          </div>

          <div className="flex items-center justify-center gap-2">
            <Button size="sm" onClick={() => setRunning((r) => !r)}>
              {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{running ? 'Pause' : 'Start'}</span>
            </Button>
            <Button size="sm" variant="secondary" onClick={handleReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </Button>
          </div>

          <div className="grid gap-2 border-t border-line pt-3 grid-cols-[1fr_88px]">
            <input
              type="text"
              value={sessionLabel}
              onChange={(e) => setSessionLabel(e.target.value)}
              placeholder="Focus topic (optional)"
              className="h-9 rounded-xl border border-line bg-surfaceMuted/60 px-3 text-[12px] text-ink placeholder:text-inkFaint focus:border-accentDark focus:outline-none"
            />
            <div className="flex items-center gap-1">
              <input
                type="number"
                min={1}
                max={120}
                aria-label="Duration in minutes"
                value={durations[mode]}
                onChange={(e) => handleDurationChange(e.target.value)}
                className="h-9 w-full rounded-xl border border-line bg-surfaceMuted/60 px-2.5 text-[12px] text-ink focus:border-accentDark focus:outline-none"
              />
              <span className="text-[11px] text-inkSoft">m</span>
            </div>
          </div>
        </div>
      )}

      {/* Collapsed Floating Pill */}
      <div className="flex items-center gap-1.5 rounded-full border border-line bg-surface/95 p-1.5 pl-3.5 shadow-sheet backdrop-blur-xl">
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="flex items-center gap-2 text-left"
          aria-label={expanded ? 'Collapse Pomodoro timer' : 'Expand Pomodoro timer'}
        >
          <span className="relative flex items-center justify-center text-action">
            <ModeIcon className="h-4 w-4" />
            {running && (
              <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-success animate-pulse" />
            )}
          </span>
          <span className="font-mono text-[13px] font-semibold text-ink tabular-nums">
            {mm}:{ss}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          aria-label={running ? 'Pause timer' : 'Start timer'}
          title={running ? 'Pause timer' : 'Start timer'}
          className="flex h-7 w-7 items-center justify-center rounded-full bg-action text-actionForeground transition-transform hover:bg-actionHover active:scale-90"
        >
          {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-label={expanded ? 'Collapse Pomodoro panel' : 'Expand Pomodoro panel'}
          title={expanded ? 'Collapse' : 'Expand'}
          className="flex h-7 w-7 items-center justify-center rounded-full bg-surfaceMuted text-inkSoft transition-colors hover:text-ink"
        >
          {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
        </button>
      </div>
    </aside>
  )
}
