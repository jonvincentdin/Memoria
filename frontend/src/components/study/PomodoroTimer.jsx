/**
 * ============================================================================
 * FILE: src/components/study/PomodoroTimer.jsx
 * PURPOSE:
 *   Interactive Focus / Short Break / Long Break timer saving completed focus
 *   sessions to `/api/workbench/studySession` for Progress tracking.
 * ============================================================================
 */

import { useEffect, useState } from 'react'
import { Coffee, Pause, Play, RotateCcw, Timer } from 'lucide-react'
import { createWorkbench } from '@/api/workbench.api'
import { useToast } from '@/context/ToastContext'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/format'

const PRESETS = {
  FOCUS: { label: 'Focus', minutes: 25 },
  SHORT_BREAK: { label: 'Short Break', minutes: 5 },
  LONG_BREAK: { label: 'Long Break', minutes: 15 },
}

/**
 * Renders a customizable Pomodoro study timer that logs completed focus blocks.
 */
export function PomodoroTimer({ onSessionLogged }) {
  const { showToast } = useToast()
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
              .then((saved) => {
                showToast(`Logged ${mins}-minute focus session!`, 'success')
                onSessionLogged?.(saved)
              })
              .catch(() => {})
          } else {
            showToast(`${PRESETS[mode].label} complete!`, 'info')
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [running, mode, durations.FOCUS, sessionLabel, showToast, onSessionLogged])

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

  return (
    <Card padding="lg" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {mode === 'FOCUS' ? (
            <Timer className="h-5 w-5 text-action" />
          ) : (
            <Coffee className="h-5 w-5 text-accentDark" />
          )}
          <h2 className="text-[19px] font-semibold text-ink">Pomodoro Timer</h2>
        </div>

        <div className="flex rounded-full bg-surfaceMuted p-1">
          {Object.entries(PRESETS).map(([key, item]) => (
            <button
              key={key}
              type="button"
              onClick={() => switchMode(key)}
              className={cn(
                'rounded-full px-3 py-1 text-[12px] font-medium transition-colors',
                mode === key ? 'bg-surface text-ink shadow-sm' : 'text-inkSoft hover:text-ink',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="py-4 text-center">
        <p className="font-display text-[56px] leading-none tracking-[-0.04em] text-ink tabular-nums">
          {mm}:{ss}
        </p>
        <p className="mt-2 text-[13px] text-inkSoft">
          {mode === 'FOCUS' ? 'Stay focused — completed sessions save to Progress.' : 'Rest your eyes.'}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <Button onClick={() => setRunning((r) => !r)}>
          {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          <span>{running ? 'Pause' : 'Start'}</span>
        </Button>
        <Button variant="secondary" onClick={handleReset}>
          <RotateCcw className="h-4 w-4" />
          <span>Reset</span>
        </Button>
      </div>

      <div className="grid gap-3 border-t border-line pt-4 sm:grid-cols-[1fr_110px]">
        <input
          type="text"
          value={sessionLabel}
          onChange={(e) => setSessionLabel(e.target.value)}
          placeholder="Optional focus topic (e.g., Networking Ch. 3)"
          className="h-10 rounded-2xl border border-line bg-surfaceMuted/60 px-3.5 text-[13px] text-ink placeholder:text-inkFaint focus:border-accentDark focus:outline-none"
        />
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            min={1}
            max={120}
            aria-label="Duration in minutes"
            value={durations[mode]}
            onChange={(e) => handleDurationChange(e.target.value)}
            className="h-10 w-full rounded-2xl border border-line bg-surfaceMuted/60 px-3 text-[13px] text-ink focus:border-accentDark focus:outline-none"
          />
          <span className="text-[12px] text-inkSoft">min</span>
        </div>
      </div>
    </Card>
  )
}
