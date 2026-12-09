/**
 * ============================================================================
 * FILE: src/context/ThemeContext.jsx
 * PURPOSE:
 *   Manages application appearance (`LIGHT`, `DARK`, `SYSTEM`), reduce-motion,
 *   compact-layout, table-view preference, and default quiz settings.
 *   Persists appearance immediately to `localStorage` ('memoria-theme') and
 *   syncs full preferences with `/api/workbench/userSettings` when signed in.
 * ============================================================================
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useAuth } from '@/context/AuthContext'
import { createWorkbench, listWorkbench, updateWorkbench } from '@/api/workbench.api'

const THEME_STORAGE_KEY = 'memoria-theme'
const TABLE_STORAGE_KEY = 'memoria-table-view'

export const DEFAULT_USER_SETTINGS = {
  appearance: 'SYSTEM',
  defaultQuestionCount: 10,
  defaultDifficulty: 'MIXED',
  defaultQuizMode: 'QUIZ',
  showExplanations: true,
  autoSave: true,
  compactLayout: false,
  reduceMotion: false,
  tableView: 'scroll',
  onboardingCompletedAt: null,
}

const ThemeContext = createContext(null)

function readStoredAppearance() {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY)
    if (raw === 'LIGHT' || raw === 'DARK' || raw === 'SYSTEM') return raw
  } catch {
    // Ignore storage access restrictions
  }
  return 'SYSTEM'
}

function readStoredTableView() {
  try {
    const raw = localStorage.getItem(TABLE_STORAGE_KEY)
    if (raw === 'cards' || raw === 'scroll') return raw
  } catch {
    // Ignore storage errors
  }
  return 'scroll'
}

function resolveSystemDark() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

/**
 * Provides theme state, user preferences, and persistence across reloads.
 */
export function ThemeProvider({ children }) {
  const { user } = useAuth()
  const [settingsId, setSettingsId] = useState(null)
  const [settings, setSettings] = useState(() => ({
    ...DEFAULT_USER_SETTINGS,
    appearance: readStoredAppearance(),
    tableView: readStoredTableView(),
  }))
  const [systemDark, setSystemDark] = useState(resolveSystemDark)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (event) => setSystemDark(event.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  // Load saved preferences from Spring workbench when signed in
  useEffect(() => {
    if (!user?.id) {
      setSettingsId(null)
      return
    }

    const controller = new AbortController()
    listWorkbench('userSettings', controller.signal)
      .then((rows) => {
        if (!Array.isArray(rows) || rows.length === 0) return
        const row = rows[0]
        setSettingsId(row.id || null)
        setSettings((prev) => ({
          ...prev,
          ...DEFAULT_USER_SETTINGS,
          ...row,
        }))
        if (row.appearance) {
          try {
            localStorage.setItem(THEME_STORAGE_KEY, row.appearance)
          } catch {
            // Ignore
          }
        }
        if (row.tableView) {
          try {
            localStorage.setItem(TABLE_STORAGE_KEY, row.tableView)
          } catch {
            // Ignore
          }
        }
      })
      .catch(() => {
        // Non-fatal: continue with local defaults
      })

    return () => controller.abort()
  }, [user?.id])

  const resolvedTheme = useMemo(() => {
    if (settings.appearance === 'DARK') return 'dark'
    if (settings.appearance === 'LIGHT') return 'light'
    return systemDark ? 'dark' : 'light'
  }, [settings.appearance, systemDark])

  // Apply root classes and theme-color meta tag
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', resolvedTheme === 'dark')
    root.classList.toggle('reduce-motion', Boolean(settings.reduceMotion))
    root.classList.toggle('compact-layout', Boolean(settings.compactLayout))

    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) {
      meta.setAttribute('content', resolvedTheme === 'dark' ? '#19201C' : '#F7F7EF')
    }
  }, [resolvedTheme, settings.reduceMotion, settings.compactLayout])

  const updateSettings = useCallback(
    async (patch) => {
      let nextMerged
      setSettings((prev) => {
        nextMerged = { ...prev, ...patch }
        return nextMerged
      })

      if (patch.appearance) {
        try {
          localStorage.setItem(THEME_STORAGE_KEY, patch.appearance)
        } catch {
          // Ignore
        }
      }
      if (patch.tableView) {
        try {
          localStorage.setItem(TABLE_STORAGE_KEY, patch.tableView)
        } catch {
          // Ignore
        }
      }

      if (!user?.id) return nextMerged

      const payload = { ...nextMerged }
      delete payload.id
      delete payload.createdAt
      delete payload.updatedAt

      if (settingsId) {
        const updated = await updateWorkbench('userSettings', settingsId, payload)
        setSettingsId(updated?.id || settingsId)
        return updated
      }

      const created = await createWorkbench('userSettings', payload)
      setSettingsId(created?.id || null)
      return created
    },
    [settingsId, user?.id],
  )

  const setAppearance = useCallback(
    (appearance) => updateSettings({ appearance }),
    [updateSettings],
  )

  const toggleTheme = useCallback(() => {
    const next = resolvedTheme === 'dark' ? 'LIGHT' : 'DARK'
    void updateSettings({ appearance: next })
  }, [resolvedTheme, updateSettings])

  const setTableView = useCallback(
    (tableView) => updateSettings({ tableView }),
    [updateSettings],
  )

  const value = useMemo(
    () => ({
      settings,
      appearance: settings.appearance,
      resolvedTheme,
      tableView: settings.tableView || 'scroll',
      setAppearance,
      toggleTheme,
      setTableView,
      updateSettings,
    }),
    [settings, resolvedTheme, setAppearance, toggleTheme, setTableView, updateSettings],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) {
    throw new Error('useTheme must be used inside a <ThemeProvider>.')
  }
  return ctx
}
