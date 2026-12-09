import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DEFAULT_SETTINGS, clamp, durationFor, formatClock, nextPhase, sanitizeSettings } from '../src/lib/pomodoro.js'

test('settings are clamped and fall back to defaults', () => {
  assert.deepEqual(sanitizeSettings(undefined), DEFAULT_SETTINGS)
  assert.deepEqual(sanitizeSettings({ focus: 500, shortBreak: 0, longBreak: 'abc', cyclesBeforeLong: 2.4 }), { focus: 120, shortBreak: 1, longBreak: 15, cyclesBeforeLong: 2 })
  assert.equal(clamp(-5, 1, 10, 3), 1)
})

test('durations come from minutes and the clock is readable', () => {
  assert.equal(durationFor('shortBreak', DEFAULT_SETTINGS), 300)
  assert.equal(formatClock(1500), '25:00'); assert.equal(formatClock(65), '1:05'); assert.equal(formatClock(-3), '0:00')
})

test('work and break phases alternate, with a long break after the configured sessions', () => {
  const settings = { ...DEFAULT_SETTINGS, cyclesBeforeLong: 2 }
  let state = { mode: 'focus', completedFocus: 0 }
  const seen = []
  for (let i = 0; i < 6; i++) { state = nextPhase(state.mode, state.completedFocus, settings, true); seen.push(state.mode) }
  assert.deepEqual(seen, ['shortBreak', 'focus', 'longBreak', 'focus', 'shortBreak', 'focus'])
  assert.equal(state.completedFocus, 3)
})

test('skipping a focus session does not count toward the long break', () => {
  assert.deepEqual(nextPhase('focus', 3, DEFAULT_SETTINGS, false), { mode: 'shortBreak', completedFocus: 3 })
  assert.deepEqual(nextPhase('longBreak', 4, DEFAULT_SETTINGS, false), { mode: 'focus', completedFocus: 4 })
})

test('the timer is mounted in the signed-in shell', () => {
  assert.match(readFileSync(new URL('../src/components/layout/workspace-shell.jsx', import.meta.url), 'utf8'), /<PomodoroTimer\s*\/>/)
})
